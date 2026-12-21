'use strict';
// Articulated racer. Positive local Z points along the trail, X toward the left ski.
const up=new V(0,1,0);
function rod(parent,color,r1,r2=r1){
 const m=at(new T.Mesh(new T.CylinderGeometry(r2,r1,1,12),mat(color)),parent);
 m.castShadow=m.receiveShadow=true;return m;
}
function join(mesh,a,b){
 const dir=new V().subVectors(b,a);
 mesh.position.lerpVectors(a,b,.5);mesh.scale.y=dir.length();
 mesh.quaternion.setFromUnitVectors(up,dir.normalize());
}
function between(a,b,k){return a.clone().lerp(b,k)}
function bendPoint(a,b,pole,l1,l2){
 const delta=b.clone().sub(a),len=max(.01,delta.length());delta.normalize();
 const along=clamp((len*len+l1*l1-l2*l2)/(2*len),0,len);
 const arc=sqrt(max(.0001,l1*l1-along*along));
 pole.addScaledVector(delta,-pole.dot(delta)).normalize();
 return a.clone().addScaledVector(delta,along).addScaledVector(pole,arc);
}
function fixedRod(parent,col,rad,start,end){
 const m=rod(parent,col,rad);join(m,new V(...start),new V(...end));return m;
}

function athlete(index){
const racer=group(scene),body=group(racer),suit=index?0x7631aa:0x1364ca,ink=0x10294b,orange=index?0x00caba:0xff471c;
const riflePoint=new V(),rifleTurn=new T.Quaternion();
let raise=0;
ball(body,ink,0,0,0,.19,.152,.151);
ball(body,suit,0,.245,0,.204,.325,.144);
ball(body,white,0,.357,0,.23,.227,.152);
ball(body,orange,0,.494,0,.227,.121,.139);
ball(body,ink,0,.575,0,.103,.087,.105);
const head=group(body,0,.6,.015);
ball(head,0xe9a06d,0,.108,.025,.121,.145,.13);
ball(head,ink,0,.121,0,.138,.149,.135);
ball(head,white,0,.192,0,.144,.101,.148);
ball(head,orange,0,.209,0,.146,.081,.149);
ball(head,orange,0,.302,0,.044,.045,.044);
ball(head,navy,0,.13,.081,.148,.068,.108);
ball(head,0x2edce0,0,.139,.107,.143,.047,.091);
for(const s of [-1,1]){
 ball(head,navy,s*.129,.092,-.005,.025,.059,.05);
 ball(body,orange,s*.203,.444,0,.085,.099,.093);
 fixedRod(body,ink,.025,[s*.157,.47,-.104],[s*.137,.098,-.112]);
}
const bib=banner(body,index?'12':'07',-.068,.326,-.157,.197,.146,'#f8ffff','#133559');
bib.rotation.x=-.11;
const sling=group(body,.098,.22,-.203);
sling.rotation.z=-.17;
const rifle=group(racer);
function shoulderRifle(r){
 const time=r.phase==='enter'?r.timer:r.phase==='shoot'||r.phase==='leave'?Nordic.entry:0;
 const reach=Nordic.ease((time-.2)/.46),sweep=Nordic.ease((time-.54)/.85);
 raise=Nordic.ease((time-1.13)/.72);
 // The rifle follows the back harness, then arcs around the right shoulder.
 riflePoint.copy(sling.position).applyQuaternion(body.quaternion).add(body.position);
 rifleTurn.copy(body.quaternion).multiply(sling.quaternion);
 rifle.position.copy(riflePoint).lerp(new V(-.34,1.48,.31),sweep);
 rifle.position.y+=.22*sin(PI*sweep);rifle.position.x-=.19*sin(PI*sweep);
 rifle.position.lerp(new V(-.135,1.411,.382),raise);
 rifle.quaternion.copy(rifleTurn).slerp(new T.Quaternion().setFromEuler(new T.Euler(.87,0,.22)),sweep)
   .slerp(new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,0)),raise);
 return {sweep,reach,putDown:Nordic.ease(time/.38)};
}
box(rifle,0x583128,0,-.078,0,.076,.412,.086);
box(rifle,ink,0,-.265,0,.092,.076,.105);
box(rifle,0xbb6329,.024,.113,0,.093,.26,.09);
tube(rifle,ink,0,.445,0,.024,.67);
tube(rifle,steel,0,.743,0,.028,.095);
box(rifle,navy,0,.786,.022,.071,.042,.091);
box(rifle,navy,.06,.252,0,.064,.21,.064);
for(const h of [.145,.314])box(rifle,ink,.005,h,0,.115,.034,.11);
function makeSki(s){
 const foot=group(racer);
 const outline=new T.Shape();outline.moveTo(-.028,-.79);outline.lineTo(.028,-.79);outline.lineTo(.04,.83);
 outline.quadraticCurveTo(.032,1.04,0,1.10);outline.quadraticCurveTo(-.032,1.04,-.04,.83);outline.closePath();
 const skiGeo=new T.ExtrudeGeometry(outline,{depth:.018,bevelEnabled:false,curveSegments:10});
 skiGeo.rotateX(PI/2);
 const pos=skiGeo.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+max(0,pos.getZ(i)-.8)**2*1.15+.029);
 skiGeo.computeVertexNormals();
 const ski=at(new T.Mesh(skiGeo,mat(0x062647)),foot);ski.castShadow=true;
 for(let i=0;i<3;i++)box(foot,i===1?white:yellow,0,.031,.56+i*.083,.068,.006,.067);
 box(foot,orange,0,.031,-.58,.059,.008,.24);
 box(foot,steel,0,.047,.01,.067,.039,.34);
 const boot=group(foot,0,.045,.15);
 ball(boot,ink,0,.066,-.129,.071,.069,.178);
 ball(boot,navy,0,.108,-.19,.064,.091,.083);
 box(boot,orange,0,.07,-.21,.139,.044,.11);
 box(boot,white,0,.03,-.118,.129,.023,.304);
 const thigh=rod(racer,ink,.105,.074),calf=rod(racer,suit,.074,.041),knee=ball(racer,navy,0,0,0,.076,.081,.08);
 const band=rod(racer,white,.068,.061),ankleBand=rod(racer,orange,.055,.05);
 const upper=rod(racer,orange,.082,.06),elbow=ball(racer,orange,0,0,0,.06,.063,.061);
 const fore=rod(racer,suit,.063,.042),cuff=rod(racer,white,.052,.045);
 const hand=ball(racer,ink,0,0,0,.054,.06,.065);
 const pole=rod(racer,0x1e435a,.012,.008),handle=rod(racer,navy,.024),stripe=rod(racer,yellow,.013);
 const basket=tube(racer,hot,0,0,0,.044,.014);
 return function pose(r,cycle,skate,lean,tilt,ready,stage){
  const phase=(cycle+(s<0?.5:0))%1,angle=phase*tau;
  const swing=.5-.5*cos(angle+.38),recover=max(0,-sin(angle))**2;
  const wide=.18+skate*(.204+.099*r.climb);
  const x=s*(.118+wide*swing*skate+.024*r.tuck+.025*ready);
  const z=skate*(.23*cos(angle+.3)-.13*sin(angle))+.145*s*ready;
  const lift=skate*recover*(.067+.06*r.climb);
  foot.position.set(x,lift,z);foot.rotation.set(-recover*.048*skate,s*((.16+.09*swing+.19*r.climb)*skate+.068*ready),s*.087*skate*sin(angle),'YXZ');
  boot.rotation.x=.41*skate*max(0,sin(angle-.48));
  const hip=body.position.clone().add(new V(.098*s,0,0));
  const ankle=new V(x,.16+lift+.045*boot.rotation.x,z-.047);
  const k=bendPoint(hip,ankle,new V(.23*s,0,1),.453,.437);
  knee.position.copy(k);join(thigh,hip,k);join(calf,k,ankle);
  join(band,between(k,ankle,.26),between(k,ankle,.44));
  join(ankleBand,between(k,ankle,.72),between(k,ankle,.85));
  const shoulder=body.localToWorld(new V(s*.209,.445,0));
  racer.worldToLocal(shoulder);
  // Double pole on each skate. Climbing staggers the two plants and shortens recovery.
  const beat=cycle*2*tau+s*.46*r.climb-.28;
  const reach=cos(beat),drive=sin(beat),t=r.phase==='ski'?r.tuck:0;
  const pushing=skate*(.44-.09*r.climb);
  const grip=new V(s*(.297+.061*r.climb)+lean*.5,
   shoulder.y-.33+skate*(.206*reach-.105*drive)-.12*ready,
   shoulder.z+.092+reach*pushing+.085*ready);
  const folded=new V(s*.097+lean,.85,.764);
  grip.lerp(folded,clamp(t,0,1));
  if(stage.reach>0){
   const contact=new V(0,s===-1?-.045:.215,0).applyQuaternion(rifle.quaternion).add(rifle.position);
   if(s===-1){
    const reach=new V(-.2,1.53,-.07);
    reach.lerp(contact,Nordic.ease((stage.sweep-.04)/.73));
    grip.lerp(reach,stage.reach);
   }else{
    grip.lerp(new V(.27,1.22,.32),stage.reach);
    grip.lerp(contact,Nordic.ease((stage.sweep-.68)/.32));
   }
  }
  const e=bendPoint(shoulder,grip,new V(s*.42,-.65,-1),.307,.293);
  hand.position.copy(grip);elbow.position.copy(e);join(upper,shoulder,e);join(fore,e,grip);join(cuff,between(e,grip,.63),between(e,grip,.84));
  const poleLift=skate*(.245*max(0,-drive))+.012+.55*clamp(t,0,1);
  const poleLength=1.395,spread=.163+.14*r.climb+.14*clamp(t,0,1)+max(0,s*(x-grip.x))*.93;
  const back=sqrt(max(0,poleLength**2-(grip.y-poleLift)**2-spread**2));
  const tip=new V(grip.x+s*spread,poleLift,grip.z-back);
  const poleHand=grip.clone().lerp(new V(.44*s,.053,.38),stage.putDown);
  tip.lerp(new V(.52*s,.053,-1.01),stage.putDown);
  join(pole,poleHand,tip);join(handle,between(poleHand,tip,-.036),between(poleHand,tip,.094));
  join(stripe,between(poleHand,tip,.18),between(poleHand,tip,.4));
  basket.position.copy(between(poleHand,tip,.965));basket.quaternion.copy(pole.quaternion);
 };
}
const legs=[makeSki(-1),makeSki(1)];
function poseSkier(r,now){
 const ready=r.phase==='ready'?1:0,cycle=r.stroke%1;
 const skiing=r.phase==='ski'||r.phase==='penalty';
 const glide=skiing?Nordic.ease(r.timer/.34):r.phase==='enter'?1-Nordic.ease(r.timer/.51):0;
 const skate=glide*(1-r.tuck);
 const wave=cos(tau*cycle),press=sin(tau*cycle*2);
 const lean=skate*.155*wave-r.side*.028*glide;
 const bob=.054*skate*press+.009*sin(now*2.7);
 const stand=r.phase==='enter'?Nordic.ease(r.timer/.53):['shoot','leave'].includes(r.phase)?1:0;
 const tilt=.38-.255*stand+.212*r.climb+.79*r.tuck+.17*press*skate+.035*ready;
 body.position.set(lean,.891+bob-.049*wave*wave*skate-.085*r.climb-.225*r.tuck,-.026-.109*r.tuck);
 body.rotation.set(tilt,skate*.16*sin(cycle*tau),r.side*.066*glide-.094*skate*wave,'ZXY');
 const stage=shoulderRifle(r);
 head.rotation.x=-tilt*.78+.12*raise;
 head.position.x=-.081*raise;head.rotation.z=.21*raise;
 for(const leg of legs)leg(r,cycle,skate,lean,tilt,ready,stage);
}
const powder=group(racer);
for(let i=0;i<42;i++)ball(powder,white,0,0,0,.017,.017,.017);

 return {racer,update(r,now,lateral){
  place(racer,Nordic.path(r),r.d,lateral,.017);
  const turn=r.phase==='enter'?Nordic.ease(r.timer/.74):['shoot','leave'].includes(r.phase)?1:0;
  racer.rotateY(-r.side*.07*(1-turn)-PI/2*turn);
  poseSkier(r,now);
  powder.visible=r.phase==='ski'||r.phase==='penalty';
  if(powder.visible)powder.children.forEach((o,i)=>{
   const u=(r.time*2.7+i*.387)%1;
   o.position.set((i%2?1:-1)*(.19+.28*sin(i*45)+u*.34),.024+u*(1-u)*(.39+.56*abs(r.side)),.2-u*2.2);
   o.scale.setScalar(.018*(1-u));
  });
 }};
}
const racers=[athlete(0),athlete(1)];
const flakes=new Float32Array(600*3);
for(let i=0;i<flakes.length;i++)flakes[i]=random()*38;
const flecks=new T.BufferGeometry();
flecks.setAttribute('position',new T.BufferAttribute(flakes.slice(),3));
const snowDrift=at(new T.Points(flecks,new T.PointsMaterial({size:.037,color:white,opacity:.83,transparent:true,depthWrite:false})),scene);
snowDrift.frustumCulled=false;

const rangeWidth=aspect=>max(5.15,2.72*aspect);
function renderPane(r,now,view,lateral,runs){
 const c=Nordic.path(r),t=c.at(r.d,lateral),g=worlds.get(r.course);
 const lane=Nordic.inScope(r),racer=racers[r.player].racer;
 g.annex.visible=!lane&&r.rule==='loop';
 g.finishSign.visible=r.lap===r.laps;g.rangeSign.visible=!g.finishSign.visible;
 g.targets.forEach((disk,i)=>{
  disk.visible=r.plates[i];
  if(disk.visible)disk.rotation.x=PI/2-(r.shots.at(-1)?.hit===i?Nordic.ease(r.flash/.35)*PI/2:0);
 });
 racers.forEach((a,i)=>{
  const other=runs[i];
  a.racer.visible=!!other&&!lane&&(i===r.player||other.phase!=='done'&&r.phase!=='enter');
  if(i!==r.player&&other&&(Nordic.inScope(other)||other.phase==='enter')){
   // Opponent waits in a shooting lane beside the trail, clear of passing skis.
   a.racer.position.set(-3.63,.02,i?1.13:-1.13);
  }else if(i===r.player)a.racer.position.set(t.x,t.y+.017,t.z);
  if(!a.racer.visible||i===r.player)return;
  // The trailing skier should never block the leader's camera.
  const pos=a.racer.position;
  if((pos.x-t.x)*t.dx+(pos.z-t.z)*t.dz<-.8&&pos.distanceTo(racer.position)<7)a.racer.visible=false;
 });
 if(!lane){
  const idle=r.phase==='ready'||r.phase==='done',side=!idle&&view===2;
  const offset=min(3.18,3.22-lateral);
  const back=idle?4.95:view===1?3.38:side?sqrt(3.65**2-offset**2):5.08;
  const p=c.at(r.d-back,idle?1.25+.12*sin(now*.43):side?lateral+offset:lateral*.78);
  const a=c.at(r.d+(idle?1.32:side?.12:3.95),lateral*(side?1:.73));
  camera.position.set(p.x,max(p.y+1.2,t.y+.56,p.y+(idle?1.76:view===1?1.48:view===2?1.38:2.06)),p.z);
  const look=new V(a.x,a.y+(idle?.59:side?.88:.71),a.z);
  camera.fov=(idle?44:view===1?60:side?48:52)+r.v*.42+max(0,1-camera.aspect)*26;
  if(r.phase==='enter'){
   const zoom=Nordic.ease(r.timer/.77),over=Nordic.ease((r.timer-1.44)/.79);
   camera.position.lerp(new V(-.74+2.69*over,1.33+.32*over,-2.92+2.42*over),zoom);
   look.lerp(new V(-.21-1.64*over,1.19+.215*over,0),zoom);
   camera.fov+=(45-camera.fov)*zoom;
  }
  camera.up.set(0,1,0);camera.lookAt(look);
 }else{
  camera.position.set(0,1.63,0);camera.up.set(0,1,0);camera.lookAt(-20,1.63,0);
  camera.fov=360/PI*Math.atan(rangeWidth(camera.aspect)/(19.87*camera.aspect));
  // Fast upward sight kick, then return to the exact calibrated target plane.
  const age=.35-r.flash;
  const kick=(1-Nordic.ease((age-.045)/.175))*Nordic.ease(age/.036);
  camera.rotateX(kick*.025);camera.rotateZ(kick*.012);
  camera.fov*=1-.045*kick;
 }
 camera.updateProjectionMatrix();sky.position.copy(camera.position);peaks.position.copy(camera.position);
 sun.target.position.copy(racer.position);sun.position.copy(racer.position).add(new V(-28,59,-31));
 snowDrift.visible=!lane;
 if(!lane){
  const p=flecks.attributes.position;const wrap=n=>n-38*Math.floor(n/38)-19;
  for(let i=0;i<flakes.length;i+=3)p.setXYZ(i/3,wrap(flakes[i]+now*.31-t.x)+t.x,wrap(flakes[i+1]-now*1.1-t.y)+t.y,wrap(flakes[i+2]-now*.34-t.z)+t.z);
  p.needsUpdate=true;
 }
 renderer.render(scene,camera);
 // Keep the brief impact mark attached to the board through optical recoil.
 if(lane&&r.flash>0){
  const shot=r.shots.at(-1);
  const spot=new V(-19.87,1.63+shot.y,-shot.x).project(camera);
  const x=spot.x*innerWidth/(runs.length*2),y=-spot.y*innerHeight/2;
  screens[r.player].impact.style.transform='translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px))';
 }
}

function draw(runs,now,views){
 const pair=runs.length===2;
 const positions=runs.map(r=>r.x);
 if(pair){
  const [a,b]=runs;
  const dist=Math.abs(a.d-b.d);
  if(!a.passSide||dist>=6||a.phase==='ready')a.passSide=a.x<=b.x?1:-1;
  if(Nordic.path(a)===Nordic.path(b)&&dist<6&&a.phase===b.phase&&!Nordic.inScope(a)&&a.phase!=='enter'&&a.phase!=='done'){
   // Keep the same passing side during close overtakes. This is visual only.
   const blend=Nordic.ease((6-dist)/4),dir=a.passSide;
   if((b.x-a.x)*dir<1.58){
    const mid=clamp((a.x+b.x)/2,-2.56,2.56);
    positions[0]+=blend*(mid-dir*.79-a.x);
    positions[1]+=blend*(mid+dir*.79-b.x);
   }
  }
 }
 runs.forEach((r,i)=>racers[i].update(r,now,positions[i]));
 renderer.setScissorTest(pair);
 runs.forEach((r,i)=>{
  const w=innerWidth/runs.length;
  renderer.setViewport(i*w,0,w,innerHeight);
  renderer.setScissor(i*w,0,w,innerHeight);
  camera.aspect=w/innerHeight;
  renderPane(r,now,views[i],positions[i],runs);
 });
}
