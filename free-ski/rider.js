'use strict';
const players=[makeSkier(0)];
function makeSkier(i){
 const root=group(scene),body=group(root),legs=[],arms=[],suit=i?0x0078ea:red,accent=i?teal:yellow;
 const dark=0x102039;
 const helmet=group(body,0,.77,.043);
 ball(helmet,dark,0,0,0,.213,.222,.216);
 ball(helmet,white,0,.082,0,.232,.204,.257);
 box(helmet,dark,0,.075,.175,.414,.093,.21);
 ball(helmet,0x21c6ec,0,.045,.208,.206,.094,.098);
 ball(helmet,accent,0,.12,-.01,.059,.177,.257);
 for(let s of [-1,1])ball(helmet,dark,s*.186,0,-.045,.056,.102,.089);
 ball(body,suit,0,.287,0,.286,.38,.19);
 ball(body,navy,0,.032,0,.272,.159,.189);
 ball(body,white,0,.35,0,.295,.227,.199);
 const bib=banner(body,'0'+(i+1),0,.351,-.201,.292,.21,'#f4faff','#10264a');
 for(const s of [-1,1]){
  const ski=group(root),arm=group(body,s*.264,.5,0),pole=group(root);
  const thigh=tube(root,dark,0,0,0,.135,1),shin=tube(root,suit,0,0,0,.114,1);
  const knee=ball(root,dark,0,0,0,.139,.142,.142);
  const boot=group(root);
  box(boot,dark,0,0,.055,.202,.25,.36);
  box(boot,accent,0,.076,0,.214,.051,.256);
  box(ski,navy,0,0,0,.151,.066,2.17);
  box(ski,suit,0,.043,0,.15,.037,2.17);
  box(ski,white,0,.069,-.77,.15,.024,.1);
  box(ski,accent,0,.08,1.155,.15,.074,.209).rotation.x=-.41;
  box(ski,accent,0,.075,-.94,.155,.023,.16);
  legs.push({s,ski,knee,boot,thigh,shin});
  ball(arm,suit,0,-.182,0,.115,.261,.123);
  tube(arm,white,0,-.317,0,.108,.081);
  tube(arm,suit,0,-.466,0,.091,.232);
  ball(arm,dark,0,-.59,.021,.102,.138,.122);
  tube(pole,dark,0,-.585,0,.019,1.37);tube(pole,accent,0,-1.17,0,.072,.038);
  arms.push({s,arm,pole});
 }
 const traceG=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(440*12*3),3);
 traceG.setAttribute('position',points);traceG.setDrawRange(0,0);
 const trace=at(new T.Mesh(traceG,new T.MeshBasicMaterial({color:0x5585b5,side:T.DoubleSide,transparent:true,opacity:.44,depthWrite:false})),scene);
 trace.frustumCulled=false;
 const powder=at(new T.InstancedMesh(shapes.rock,mat(white),30),root);
 powder.frustumCulled=false;
 return {root,body,helmet,legs,arms,trace,points,powder};
}
// The bib material belongs to the racer for the lifetime of the page.

const up=new V(0,1,0),temp=new V();
function connect(o,a,b){
 o.position.lerpVectors(a,b,.5);temp.subVectors(b,a);
 o.scale.y=temp.length();o.quaternion.setFromUnitVectors(up,temp.normalize());
}
function pose(r,c,t){
 const {root,body,legs,arms,helmet,powder}=players[r.index];
 const phase=1-r.stroke/.69,drive=smooth((phase-.29)/.42),stroke=smooth(phase/.24)*(1-smooth((phase-.73)/.27));
 const f=r.flight,fly=smooth(r.air/2.4),edge=smooth(r.edge);
 const eagle=f?f.eagle*f.pose:0,daffy=f?f.daffy*f.pose:0,open=max(eagle,daffy);
 const flip=f?.flip||0,rollUp=sin(flip*.5)**2*(1-open);
 const tuck=mix(r.tuck*(1-stroke)*(1-.55*fly),.92,rollUp)*(1-open);
 const lean=f?.eligible?f.bank:r.lean;
 const turn=r.a+r.side*edge*1.48+lean*r.sharp*.24;
 const dx=sin(turn),dz=cos(turn),h=c.height;
 root.position.set(r.x,r.y+.026,r.z);
 const slope=atan((h(r.x-dx,r.z-dz)-h(r.x+dx,r.z+dz))*.5);
 const roll=atan((h(r.x+dz,r.z-dx)-h(r.x-dz,r.z+dx))*.5);
 const pitch=atan2(-r.vy,hypot(r.vx,r.vz));
 const airborne=f?.landing?fly*smooth((f.remaining-.1)/.59):fly;
 const angle=mix(slope,pitch-.105,airborne);
 root.rotation.set(angle+flip,turn,roll*(1-fly)-lean*fly*.27,'YXZ');
 // Rotate around the skier's centre of mass, keeping the camera level.
 if(flip){
  const pivot=new V(0,.92,0);
  root.position.add(pivot.clone().applyAxisAngle(new V(1,0,0),angle).applyAxisAngle(up,turn))
   .sub(pivot.applyQuaternion(root.quaternion));
 }
 const crouch=.25*tuck+.09*edge+.16*fly*(1-open)+.06*sin(PI*r.landed/.22);
 body.position.set(lean*.144,.965-crouch,-.084-.176*tuck);
 body.rotation.set(.29-.27*open+.79*tuck+.32*stroke*drive,-edge*r.side*.39,-lean*(.29+.18*r.sharp));
 helmet.rotation.x=-body.rotation.x*.78;
 for(const {s,ski,knee,thigh,shin,boot} of legs){
  const x=s*(.19+.103*tuck+.141*r.brake);
  ski.position.set(x,.052,0);ski.rotation.set(0,-s*r.brake*.245,-lean*.18);
  boot.position.set(x,.21,0);boot.rotation.y=ski.rotation.y;
  knee.position.set(x+.13*lean,.605-.119*tuck,.118+.149*tuck);
  if(open){
   // Knees and boots move with the skis, including the fore/aft split.
   const wide=eagle*(1-.25*daffy),split=daffy*(1-.19*eagle);
   const leg=new V(s*.10,-.735,.016).applyAxisAngle(new V(1,0,0),-s*split*1.03)
    .applyAxisAngle(new V(0,0,1),s*wide*1.14);
   const start=body.position.clone().add(new V(s*.144,0,0));
   boot.position.lerp(start.clone().add(leg),open);
   knee.position.lerp(start.clone().addScaledVector(leg,.5).add(new V(0,0,.07)),open);
   ski.rotation.set(-s*1.29*daffy,s*.19*wide,s*.48*wide,'YXZ');
   boot.rotation.copy(ski.rotation);
   ski.position.copy(boot.position).add(new V(0,-.158,0).applyQuaternion(ski.quaternion));
  }
  const hip=new V(s*.144,0,0).applyQuaternion(body.quaternion).add(body.position);
  connect(thigh,hip,knee.position);connect(shin,knee.position,boot.position);
 }
 for(const {s,arm,pole} of arms){
  const swing=mix(-PI/2,1.13,drive);
  arm.rotation.x=mix(-.15-.86*tuck+.39*fly*(1-open),swing,stroke)-body.rotation.x;
  arm.rotation.z=s*(.29+.15*edge+1.04*fly+.65*eagle-.93*rollUp-.32*tuck-.2*stroke);
  pole.position.set(0,-.59,.02).applyQuaternion(arm.quaternion).add(arm.position).applyQuaternion(body.quaternion).add(body.position);
  const clearance=Math.acos(clamp((pole.position.y-.025)/1.27));
  pole.rotation.set(Math.max(clearance,mix(1.04+.53*tuck,1.26*drive,stroke)),0,s*(.085+open*.47));
 }
 powder.visible=!r.air&&r.speed>2;
 if(powder.visible){
  const helper=new T.Object3D(),amount=(.25+.74*edge+.35*r.sharp+.26*r.brake)*clamp(r.speed/12);
  for(let j=0;j<30;j++){
   const u=(t*2.8+j*.618)%1;
   helper.position.set((j%2?1:-1)*(.25+u*amount*(.8+sin(j*3))),u*amount*(2-1.2*u)*(.65+.5*cos(j)), -u*2.6-.2);
   helper.scale.setScalar((1-u)*amount*.155);helper.updateMatrix();powder.setMatrixAt(j,helper.matrix);
  }
  powder.instanceMatrix.needsUpdate=true;
 }
}
function tracksBehind(r,c){
 const {trace,points}=players[r.index],last=r.trail.at(-1);
 if(!r.trail.length)trace.geometry.setDrawRange(0,0);
 if(r.air){r.lifted=true;return}
 if(last&&hypot(last.x-r.x,last.z-r.z)<.48)return;
 const w=.19+.103*r.tuck+.141*r.brake,d=.055+.24*r.edge+.06*r.sharp;
 const corners=[-w-d,-w+d,w-d,w+d].map(off=>{
  let x=r.x+cos(r.a)*off,z=r.z-sin(r.a)*off;
  return [x,c.height(x,z)+.048,z];
 });
 if(last&&!r.lifted){
  let i=(r.drawn||0)%440*12;
  for(const j of [0,2])for(const v of [last.corners[j],last.corners[j+1],corners[j],corners[j],last.corners[j+1],corners[j+1]])points.setXYZ(i++,...v);
  r.drawn=(r.drawn||0)+1;trace.geometry.setDrawRange(0,Math.min(440,r.drawn)*12);points.needsUpdate=true;
 }
 r.lifted=false;r.trail=[{x:r.x,z:r.z,corners}];
}

function view(r,menu,delta){
 const w=innerWidth,h=innerHeight,wide=w>780;
 const a=menu?.34:r.yaw-(r.flight?.daffy||0)*(r.flight?.pose||0)*.68;
 const air=smooth(r.air/21);
 const slope=atan((hill.height(r.x,r.z-6)-hill.height(r.x+sin(a)*13,r.z+cos(a)*13))/19);
 const flight=atan2(-r.vy,hypot(r.vx,r.vz));
 const target=mix(slope,clamp(.38+.54*flight,.25,1.01),air);
 r.camSlope=mix(r.camSlope??target,target,1-exp(-delta*7.8));
 const dist=menu?(wide?6.2:7.2):5.4+r.speed*.029+air*.59;
 const arm=menu?clamp(slope-.06,.19,1.08):min(1.41,r.camSlope+.25);
 const reach=dist*cos(arm),z=r.z-cos(a)*reach;
 let x=r.x-sin(a)*reach,yaw=a;
 const section=hill.pass?.(z);
 if(section){
  const w=max(.28,section.width-2.2);
  x=clamp(x,section.x-w,section.x+w);
  if(!menu)yaw=atan2(r.x-x,r.z-z);
 }
 const ground=hill.height(x,z);
 let y=max(ground+1.14,r.y+1.0+sin(arm)*dist);
 if(section?.inside){
  const side=clamp(abs(x-section.x)/section.width);
  y=min(y,ground+section.roof*(.34+.58*Math.sqrt(1-side*side))-.36);
 }
 camera.position.set(x,y,z);
 const pitch=atan2(y-r.y-.9,hypot(x-r.x,z-r.z));
 camera.rotation.set((menu?-pitch+(wide?.068:.045):-pitch+.14-air*.16+(section?.shade||0)*.078)+r.tilt,PI+yaw,0,'YXZ');
 camera.aspect=w/h;camera.fov=menu?49:59+clamp(r.speed/56)*12+(w<h?10:0);
 camera.clearViewOffset();
 if(menu)camera.setViewOffset(w,h,wide?-w*.208:0,wide?0:h*.188,w,h);
 camera.updateProjectionMatrix();setScene(r);
}