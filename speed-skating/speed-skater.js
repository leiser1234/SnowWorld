'use strict';
// Articulated speed skater in the Biathlon character style.
// Local Z points along the ice and local X points to the skater's left.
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


const outfits=[
 {suit:0x1364ca,trim:0xff471c,tag:'07'},{suit:0x7631aa,trim:0x00caba,tag:'12'},
 {suit:0x0c8f6a,trim:0xffc02e,tag:'23'},{suit:0x33425f,trim:0xf05aa2,tag:'31'}
];
// Each pose is [phase, x, y, z]. A leg glides under the hips, pushes out to the
// side, then swings home behind the body. In bends the outside skate steps over
// the inside one, which in turn pushes underneath.
const strides={
 left:[[0,.05,0,.12],[.3,.06,0,.06],[.58,.50,0,-.20],[.70,.43,.13,-.46],[.87,.13,.15,-.33],[1,.05,0,.12]],
 crossLeft:[[0,.24,0,.13],[.3,.06,0,.03],[.56,-.36,0,-.24],[.70,-.31,.12,-.50],[.87,.06,.16,-.32],[1,.24,0,.13]],
 crossRight:[[0,.21,0,.17],[.3,.0,0,.05],[.57,-.46,0,-.16],[.70,-.36,.15,.08],[.84,-.04,.25,.33],[1,.21,0,.17]]
};
strides.right=strides.left.map(([p,x,y,z])=>[p,-x,y,z]);
const footAt=(keys,p,out)=>{
 let i=1;while(p>keys[i][0])i++;
 const a=keys[i-1],b=keys[i],t=Speed.ease((p-a[0])/(b[0]-a[0]));
 return out.set(a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2]),a[3]+t*(b[3]-a[3]));
};
const helper=new T.Object3D();

function skater(index){
 const {suit,trim,tag}=outfits[index],ink=0x10294b;
 const racer=group(scene),body=group(racer);
 ball(body,ink,0,0,0,.19,.152,.151);ball(body,suit,0,.245,0,.204,.325,.144);
 ball(body,white,0,.357,0,.23,.227,.152);ball(body,trim,0,.494,0,.227,.121,.139);
 ball(body,ink,0,.575,0,.103,.087,.105);
 const head=group(body,0,.6,.015);
 ball(head,0xe9a06d,0,.108,.025,.121,.145,.13);ball(head,ink,0,.121,0,.138,.149,.135);
 ball(head,white,0,.192,0,.144,.101,.148);ball(head,trim,0,.209,0,.146,.081,.149);
 ball(head,trim,0,.302,0,.044,.045,.044);ball(head,navy,0,.13,.081,.148,.068,.108);
 ball(head,0x2edce0,0,.139,.107,.143,.047,.091);
 for(const s of [-1,1]){ball(head,navy,s*.129,.092,-.005,.025,.059,.05);ball(body,trim,s*.203,.444,0,.085,.099,.093)}
 const bib=banner(body,tag,0,.30,-.158,.235,.174,'#f8ffff','#133559');bib.rotation.x=-.11;

 const legs=[-1,1].map(s=>{
  const foot=group(racer);
  // Long blade with a hinge at the toe. The heel lifts at the end of a push.
  box(foot,0xe6f6ff,0,.018,.03,.016,.036,.50);box(foot,trim,0,.047,.03,.03,.026,.40);
  box(foot,steel,0,.066,.135,.055,.03,.06);box(foot,steel,0,.062,-.115,.05,.022,.05);
  const boot=group(foot,0,.078,.135);
  ball(boot,ink,0,.052,-.135,.069,.066,.172);ball(boot,navy,0,.096,-.197,.064,.092,.083);
  box(boot,trim,0,.052,-.215,.135,.044,.11);box(boot,white,0,.012,-.13,.122,.022,.28);
  const thigh=rod(racer,ink,.105,.074),calf=rod(racer,suit,.074,.041),knee=ball(racer,navy,0,0,0,.076,.081,.08);
  const band=rod(racer,white,.068,.061),ankleBand=rod(racer,trim,.055,.05);
  const upper=rod(racer,trim,.082,.06),elbow=ball(racer,trim,0,0,0,.06,.063,.061);
  const fore=rod(racer,suit,.063,.042),cuff=rod(racer,white,.052,.045),hand=ball(racer,ink,0,0,0,.054,.06,.065);
  return {s,foot,boot,thigh,calf,knee,band,ankleBand,upper,elbow,fore,cuff,hand,last:null,down:false};
 });

 // Blade marks stay on the ice for about ten seconds.
 const marks=new Float32Array(6*900),line=new T.BufferGeometry(),coords=new T.BufferAttribute(marks,3);
 line.setAttribute('position',coords);
 const trail=at(new T.LineSegments(line,new T.LineBasicMaterial({color:0xfaffff,transparent:true,opacity:.55,depthWrite:false})),scene);
 trail.frustumCulled=false;
 const chips=at(new T.InstancedMesh(shapes.ball,mat(white),26),racer);chips.frustumCulled=false;
 let cursor=0,owner=null;
 const pos=new V(),alt=new V(),hip=new V(),ankle=new V(),grip=new V(),rear=new V(),shoulder=new V(),world=new V();

 function pose(r,now){
  const ready=r.phase==='ready',done=r.phase==='done',cycle=r.stroke%1,wave=sin(tau*cycle);
  const move=ready?0:clamp(r.v/6,.25,1),amount=move*(1-.45*r.glide)*(done?.55:1),cross=r.cross;
  const upright=ready?.62:done?Speed.ease((r.timer-.5)/1.8)*.8:0,crouch=1-upright;
  const jolt=r.wobble*sin(now*19)*.09,lean=clamp(r.lean,-.62,.62)+jolt-r.bump*.13;
  const hipY=.885-crouch*(.205+.045*r.effort+.03*cross)+.02*amount*cos(tau*2*cycle)+(ready?.008*sin(now*2.7):0);
  const shift=.15*amount*(1-cross)*wave;
  body.position.set(shift+sin(lean)*hipY*.62-r.bump*.07,hipY*cos(lean*.8),-.17*crouch);
  const pitch=.16+crouch*(.72+.12*r.effort+.08*r.glide),twist=amount*(.13+.10*cross)*wave;
  body.rotation.set(pitch,twist,-lean*.86-shift*.42,'ZXY');
  head.rotation.set(-pitch*.74,-twist*.6+clamp(r.lean,0,.5)*.3,lean*.4);

  for(const leg of legs){
   const {s}=leg,p=(cycle+(s<0?.5:0))%1;
   footAt(s>0?strides.left:strides.right,p,pos);
   if(cross>.01)pos.lerp(footAt(s>0?strides.crossLeft:strides.crossRight,p,alt),cross);
   pos.x=s*.085+(pos.x-s*.05)*amount;pos.z*=amount;pos.y*=amount;
   if(ready){pos.set(s*.15,0,s*.17)}
   else if(done){pos.x+=s*.05*upright}
   // Keep the push inside the length of the leg so knees never snap straight.
   hip.set(.098*s,0,0).applyQuaternion(body.quaternion).add(body.position);
   const dy=hip.y-pos.y-.16,flat=sqrt(max(.01,.872**2-dy*dy)),ox=pos.x-hip.x,oz=pos.z-.05-hip.z,len=sqrt(ox*ox+oz*oz);
   if(len>flat){pos.x=hip.x+ox*flat/len;pos.z=hip.z+.05+oz*flat/len}
   const push=clamp((p-.3)/.28,0,1)*(p<.66?1:0),toe=(ready?.32:.05+.27*push*(1-cross))*s;
   const heel=ready?0:.55*amount*Speed.ease((p-.47)/.1)*(1-Speed.ease((p-.64)/.1));
   leg.foot.position.copy(pos);
   leg.foot.rotation.set(pos.y*.9,toe+(cross>.4?.05:0),-lean*.8+s*.30*push*amount*(1-cross),'YXZ');
   leg.boot.rotation.x=heel;
   ankle.set(0,.092,-.185).applyAxisAngle(new V(1,0,0),heel).add(leg.boot.position).applyQuaternion(leg.foot.quaternion).add(pos);
   const k=bendPoint(hip,ankle,new V(.20*s+lean*.5,.1,1),.453,.437);
   leg.knee.position.copy(k);join(leg.thigh,hip,k);join(leg.calf,k,ankle);
   join(leg.band,between(k,ankle,.26),between(k,ankle,.44));join(leg.ankleBand,between(k,ankle,.72),between(k,ankle,.85));

   shoulder.set(s*.209,.445,0).applyQuaternion(body.quaternion).add(body.position);
   // Hands rest behind the back on the glide. Both arms drive a sprint and the
   // outside arm keeps swinging through bends.
   const fold=clamp(1.75-r.effort*2.5,0,1)*(1-(s<0?cross*.9:0))*(1-upright)*(1-r.wobble*.8);
   const swing=-s*wave*amount;
   grip.set(shoulder.x+s*(.10+.10*abs(swing))-swing*.10*s,shoulder.y-.36+.17*max(0,swing)+.10*max(0,-swing),shoulder.z+.06+.43*swing);
   if(ready)grip.set(shoulder.x+s*.1,shoulder.y-.33,shoulder.z-s*.34);
   if(done)grip.lerp(alt.set(shoulder.x+s*.24,shoulder.y+.53+.03*sin(now*7+s),shoulder.z-.02),upright);
   rear.set(-s*.045,.075+.05*s,-.215).applyQuaternion(body.quaternion).add(body.position);
   grip.lerp(rear,fold);
   grip.x+=s*r.wobble*.26;grip.y+=r.wobble*.17;
   const e=bendPoint(shoulder,grip,new V(s*(.5+.5*fold),-.55+.9*fold,-1),.307,.293);
   leg.hand.position.copy(grip);leg.elbow.position.copy(e);
   join(leg.upper,shoulder,e);join(leg.fore,e,grip);join(leg.cuff,between(e,grip,.63),between(e,grip,.84));
   leg.down=!ready&&pos.y<.012;leg.push=push*amount;
  }
 }
 function mark(r){
  if(owner!==r){owner=r;marks.fill(0);cursor=0;coords.needsUpdate=true;for(const leg of legs)leg.last=null}
  racer.updateMatrixWorld();
  for(const leg of legs){
   if(!leg.down){leg.last=null;continue}
   world.copy(leg.foot.position);world.y=.012;racer.localToWorld(world);world.y=.013;
   if(!leg.last){leg.last=world.clone();continue}
   const gap=leg.last.distanceTo(world);
   if(gap<.22)continue;
   if(gap<3){marks.set(leg.last.toArray(),cursor*6);marks.set(world.toArray(),cursor*6+3);cursor=(cursor+1)%900;coords.needsUpdate=true}
   leg.last.copy(world);
  }
 }
 return {racer,trail,update(r,now){
  place(racer,course,r.d,r.x,.012);
  racer.rotateY(-clamp(r.side*.05,-.16,.16));
  pose(r,now);mark(r);
  const leg=legs[0].push>legs[1].push?legs[0]:legs[1],snow=r.edge,power=clamp(leg.push*r.effort*.8+snow+r.hit,0,1.4);
  chips.visible=r.phase==='race'&&power>.12;
  if(chips.visible){
   for(let i=0;i<26;i++){
    const u=(r.time*2.9+i*.387)%1,a=leg.foot.position;
    helper.position.set(a.x+(sin(i*45)*.18+leg.s*u*.34)*(1+snow),.03+u*(1-u)*(.34+1.1*snow),a.z-.15-u*1.7);
    helper.scale.setScalar(.017*(1-u)*(.5+power));helper.updateMatrix();chips.setMatrixAt(i,helper.matrix);
   }
   chips.instanceMatrix.needsUpdate=true;
  }
 }};
}
const cast=outfits.map((_,i)=>skater(i));
let seedSnow=new Float32Array(600*3);
for(let i=0;i<seedSnow.length;i++)seedSnow[i]=random()*38;
const flecks=new T.BufferGeometry();flecks.setAttribute('position',new T.BufferAttribute(seedSnow.slice(),3));
const snowDrift=at(new T.Points(flecks,new T.PointsMaterial({size:.037,color:white,opacity:.83,transparent:true,depthWrite:false})),scene);
snowDrift.frustumCulled=false;

function renderPane(r,now,view,all,humans){
 const c=course,t=c.at(r.d,r.x),idle=r.phase==='ready',side=!idle&&view===2;
 ovalRoot.finishSign.visible=r.lap===r.laps;ovalRoot.lapSign.visible=!ovalRoot.finishSign.visible;
 const offset=min(3.18,3.22-r.x),back=idle?4.95:view===1?3.38:side?sqrt(max(.1,3.65**2-offset**2)):5.08;
 const p=c.at(r.d-back,idle?r.x+1.25+.12*sin(now*.43):side?r.x+offset:r.x*.80);
 const a=c.at(r.d+(idle?1.32:side?.12:3.95),r.x*(idle?1:side?1:.76));
 camera.position.set(p.x,idle?1.76:view===1?1.5:side?1.38:2.12,p.z);
 const look=new V(a.x,idle?.62:side?.8:.70,a.z);
 camera.fov=(idle?44:view===1?60:side?48:52)+r.v*.42+max(0,1-camera.aspect)*26;
 if(r.phase==='done'){
  // Swing round to face the skater during the lap of honour.
  const k=Speed.ease((r.timer-.4)/1.9),f=c.at(r.d+3.3,r.x-1.9);
  camera.position.lerp(new V(f.x,1.42,f.z),k);
  const m=c.at(r.d,r.x-2.7*sin(PI*k));camera.position.lerp(new V(m.x,1.9,m.z),.55*sin(PI*k));
  look.lerp(new V(t.x,.86,t.z),k);
 }
 camera.position.x+=sin(now*47)*.03*r.hit;camera.position.y+=sin(now*39)*.03*r.hit;
 camera.up.set(0,1,0);camera.lookAt(look);camera.updateProjectionMatrix();
 cast.forEach((actor,i)=>{
  const o=all[i];
  // Someone right in front of the lens would hide your own skater.
  const near=o&&o!==r&&hypotXZ(actor.racer.position,camera.position)<2.8;
  actor.racer.visible=!!o&&!near;actor.trail.visible=!!o;
 });
 sky.position.copy(camera.position);peaks.position.copy(camera.position);
 sun.target.position.set(t.x,0,t.z);sun.position.set(t.x-28,59,t.z-31);
 const q=flecks.attributes.position,wrap=n=>n-38*Math.floor(n/38)-19;
 for(let i=0;i<seedSnow.length;i+=3)q.setXYZ(i/3,wrap(seedSnow[i]+now*.31-t.x)+t.x,wrap(seedSnow[i+1]-now*1.1),wrap(seedSnow[i+2]-now*.34-t.z)+t.z);
 q.needsUpdate=true;
 renderer.render(scene,camera);
}
const hypotXZ=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function draw(all,humans,now,views){
 all.forEach((r,i)=>cast[i].update(r,now));
 renderer.setScissorTest(humans===2);
 for(let i=0;i<humans;i++){
  const w=innerWidth/humans;
  renderer.setViewport(i*w,0,w,innerHeight);renderer.setScissor(i*w,0,w,innerHeight);
  camera.aspect=w/innerHeight;renderPane(all[i],now,views[i],all,humans);
 }
}
