'use strict';
// Use the actual Pine Run scene and origin so changes to its hills carry through.
showRoute(Nordic.courses[0],true);
const rink=group(scene,36,-1.15,13);
const upAxis=new V(0,1,0);
function bar(parent,col,r){
 const m=at(new T.Mesh(new T.CylinderGeometry(r,r,1,10),mat(col)),parent);m.castShadow=true;return m;
}
function fit(m,a,b){
 const v=b.clone().sub(a);m.position.lerpVectors(a,b,.5);m.scale.y=v.length();
 m.quaternion.setFromUnitVectors(upAxis,v.normalize());return m;
}
function stick(parent,col,r,a,b){return fit(bar(parent,col,r),new V(...a),new V(...b))}
function groundSpot(parent,r,color,opacity){
 const m=at(new T.Mesh(new T.CircleGeometry(r,48),new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false})),parent);
 m.rotation.x=-PI/2;return m;
}
const goals=[1,-1].map(side=>{
 const goal=group(rink,side*Lake.goal,0,0),w=Lake.width;
 goal.rotation.y=side>0?0:PI;
 const lines=[];
 function line(a,b){lines.push(...a,...b)}
 for(const s of [-1,1]){
  stick(goal,0xe83323,.063,[0,0,s*w],[0,1.45,s*w]);
  stick(goal,white,.044,[0,.06,s*w],[1.14,.06,s*w]);
  stick(goal,white,.04,[0,1.45,s*w],[.84,1.45,s*w]);
  stick(goal,white,.04,[1.14,0,s*w],[.84,1.45,s*w]);
  for(let j=0;j<=10;j++){
   const t=j/10;line([0,1.45*t,s*w],[1.14-.3*t,1.45*t,s*w]);
   line([1.14*t,0,s*w],[.84*t,1.45,s*w]);
  }
 }
 stick(goal,0xe83323,.064,[0,1.45,-w],[0,1.45,w]);
 stick(goal,white,.04,[.84,1.45,-w],[.84,1.45,w]);
 stick(goal,white,.05,[1.14,.06,-w],[1.14,.06,w]);
 for(let j=0;j<=30;j++){
  const z=w*(j/15-1);
  line([1.14,0,z],[.84,1.45,z]);line([.84,1.45,z],[0,1.45,z]);
 }
 for(let j=0;j<=11;j++){
  const t=j/11;
  line([1.14-.3*t,1.45*t,-w],[1.14-.3*t,1.45*t,w]);
  line([.84*t,1.45,-w],[.84*t,1.45,w]);
 }
 const net=new T.BufferGeometry();net.setAttribute('position',new T.Float32BufferAttribute(lines,3));
 at(new T.LineSegments(net,new T.LineBasicMaterial({color:0xfeffff,transparent:true,opacity:.9})),goal);
 const crease=at(new T.Mesh(new T.RingGeometry(2.32,2.4,48,1,PI/2,PI),mat(0xcd564b)),goal,0,.016,0);
 crease.rotation.x=-PI/2;
 return goal;
});
const puck=tube(rink,0x0b162b,0,0,0,.174,.122);
const puckShadow=groundSpot(rink,.21,0x0f3554,.38);
const pin=at(new T.Mesh(new T.RingGeometry(.25,.287,32),new T.MeshBasicMaterial({color:0xffdf42})),rink);
pin.rotation.x=-PI/2;
const lockMark=at(new T.Mesh(new T.TorusGeometry(.26,.045,8,32),new T.MeshBasicMaterial({color:0xffba18,depthTest:false})),rink);
lockMark.renderOrder=4;
const aimLine=group(rink);
for(let i=0;i<8;i++)tube(aimLine,0xffd560,0,.022,1.42+i*.44,.055,.01);
const colors=[0xf63b24,0x7137ca],trim=[0xffbe32,0x44f5d0];
function limbs(root,side,index){
 const skate=group(root);
 ball(skate,navy,0,.165,.034,.087,.087,.183);
 box(skate,navy,0,.224,-.014,.141,.17,.155);
 box(skate,white,0,.27,-.01,.153,.045,.168);
 for(const z of [-.09,.109])box(skate,steel,0,.065,z,.039,.098,.041);
 box(skate,0xb3d2e7,0,.032,.026,.034,.042,.39);
 box(skate,steel,0,.012,.028,.035,.017,.384);
 const thigh=bar(root,navy,.109),shin=bar(root,0x173865,.084),knee=ball(root,navy,0,0,0,.11,.11,.11);
 const sock=bar(root,trim[index],.086),upper=bar(root,colors[index],.094),lower=bar(root,navy,.071);
 const elbow=ball(root,colors[index],0,0,0,.094,.094,.094),glove=ball(root,navy,0,0,0,.092,.109,.11);
 const sleeve=bar(root,white,.08),pad=box(root,white,0,0,0,.30,.65,.18);
 const mitt=side>0?ball(root,navy,0,0,0,.215,.219,.134):box(root,white,0,0,0,.31,.39,.17);
 if(side>0)ball(mitt,trim[index],0,0,.72,.72,.74,.42);
 else box(mitt,colors[index],0,.04,.093,.26,.075,.018);
 box(pad,colors[index],0,-.12,.095,.269,.068,.015);
 box(pad,navy,0,.07,.072,.224,.029,.018);
 return {skate,pose(hip,shoulder,pos,hand,bend,goalie,butterfly,shape){
  pad.visible=mitt.visible=goalie;
  if(goalie){
   mitt.position.copy(hand);
   pad.position.set(pos.x-side*.28*butterfly,.405-.235*butterfly,.214);
   pad.rotation.z=side*1.52*butterfly;
  }
  skate.position.copy(pos);
  const ankle=pos.clone().add(new V(0,.195,-.019));
  knee.position.lerpVectors(hip,ankle,.49);knee.position.z+=bend;knee.position.x+=.056*side;
  if(shape){
   // Keep both halves of the leg the same length as the hips descend.
   const leg=ankle.clone().sub(hip);
   const forward=new V(0,leg.z,-leg.y).normalize();
   const lift=Math.sqrt(max(0,.415**2-leg.lengthSq()/4));
   knee.position.lerp(hip.clone().lerp(ankle,.5).addScaledVector(forward,lift),shape);
   const pivot=new V(0,.195,-.019);
   skate.position.add(pivot.clone().sub(pivot.applyQuaternion(skate.quaternion)));
  }
  if(goalie)knee.position.lerp(new V(side*.225,.2,.17),butterfly);
  fit(thigh,hip,knee.position);fit(shin,knee.position,ankle);
  fit(sock,ankle.clone().lerp(knee.position,.23),ankle.clone().lerp(knee.position,.42));
  elbow.position.lerpVectors(shoulder,hand,.49);elbow.position.y-=.09;elbow.position.z-=.1;elbow.position.x+=.092*side;
  if(shape){
   const arm=hand.clone().sub(shoulder);
   const outward=new V(side,-.91,-.3);
   outward.addScaledVector(arm,-outward.dot(arm)/max(.001,arm.lengthSq())).normalize();
   const flex=Math.sqrt(max(0,.36**2-arm.lengthSq()/4));
   elbow.position.lerp(shoulder.clone().lerp(hand,.5).addScaledVector(outward,flex),shape);
  }
  fit(upper,shoulder,elbow.position);fit(lower,elbow.position,hand);
  fit(sleeve,elbow.position.clone().lerp(hand,.48),elbow.position.clone().lerp(hand,.73));
  glove.position.copy(hand);
 }};
}
function makePlayer(i){
 const col=colors[i],accent=trim[i],base=group(rink),root=group(base),body=group(root);
 ball(body,navy,0,.008,0,.227,.176,.167);
 ball(body,col,0,.278,0,.252,.376,.18);
 ball(body,white,0,.473,0,.286,.152,.179);
 ball(body,col,0,.518,0,.268,.115,.164);
 ball(body,accent,0,.122,0,.232,.059,.168);
 const head=group(body,0,.65,0);
 ball(head,0xa25233,0,.086,0,.177,.191,.17);
 ball(head,i?0x9d593b:0xf2a575,0,.079,.067,.166,.163,.14);
 for(let s of [-1,1]){
  ball(head,navy,s*.062,.10,.196,.017,.024,.015);
  ball(head,navy,s*.157,.073,0,.037,.074,.061);
 }
 ball(head,0xeb9257,0,.048,.203,.023,.022,.024);
 const hat=group(head);
 ball(hat,col,0,.216,-.011,.186,.136,.191);
 ball(hat,white,0,.167,.005,.197,.063,.202);
 ball(hat,accent,0,.356,-.013,.064,.068,.064);
 const helmet=group(head);
 ball(helmet,navy,0,.195,0,.204,.151,.213);
 ball(helmet,col,0,.226,.02,.205,.121,.213);
 box(helmet,navy,0,.177,.157,.347,.032,.156);
 for(let j=0;j<3;j++)stick(helmet,steel,.008,[-.16,.015+j*.047,.212],[.16,.015+j*.047,.212]);
 for(let s of [-1,1])stick(helmet,steel,.009,[s*.142,-.026,.197],[s*.162,.18,.212]);
 const scarf=group(body,0,.586,0);ball(scarf,accent,0,0,0,.204,.078,.197);
 const tail=group(scarf,.076,0,-.165);box(tail,accent,0,-.17,0,.14,.364,.046);
 box(tail,white,0,-.317,0,.146,.026,.05);
 const number=banner(body,i?'12':'07',0,.341,-.181,.23,.19,'#112945');
 number.rotation.x=-.13;
 const arms=[limbs(root,-1,i),limbs(root,1,i)];
 const gear=group(root),shaft=bar(gear,navy,.028),blade=bar(gear,0x182137,.057),tape=bar(gear,white,.033);
 const shadow=groundSpot(base,.48,0x165172,.24);shadow.position.y=.012;shadow.scale.y=.61;
 const ring=at(new T.Mesh(new T.RingGeometry(.61,.66,48),new T.MeshBasicMaterial({color:col})),base,0,.017,0);
 ring.rotation.x=-PI/2;
 const trail=new T.BufferGeometry(),data=new Float32Array(6*800);
 const coords=new T.BufferAttribute(data,3);trail.setAttribute('position',coords);
 const marks=at(new T.LineSegments(trail,new T.LineBasicMaterial({color:0xfaffff,transparent:true,opacity:.47,depthWrite:false})),rink);
 marks.frustumCulled=false;
 let cursor=0,prev=[],owner;
 return {base,pose(g,p,now,preview){
  marks.visible=base.visible=!!p;if(!p)return;
  if(owner!==g){data.fill(0);coords.needsUpdate=true;owner=g;prev=[]}
  const f=g.figure,keeper=g.goalie&&i===1;
  base.position.set(p.x,0,p.z);root.rotation.y=p.face;root.position.y=p.y;
  ring.visible=!preview&&g.p.length>1;
  gear.visible=helmet.visible=!f;hat.visible=scarf.visible=f;
  number.visible=!f;
  const shape=Nordic.ease(p.shape),back=f&&!p.move?p.back/PI:0;
  const cycle=p.stride,move=clamp(p.speed/5,0,1)*(1-shape),swing=sin(cycle)*move*(1-2*back);
  const j=Lake.jumps[p.jump],flight=p.move==='jump',land=p.move==='landing';
  const rise=flight?clamp((p.elapsed-.44)/j.air,0,1):0;
  const coil=flight?sin(PI*clamp(p.elapsed/.44,0,1)):0;
  const open=land?Nordic.ease((p.elapsed-.44-j.air)/.23):0;
  const tight=flight?sin(PI*rise)**.48:0;
  const sit=p.sit*shape,camel=p.spin===2?shape*(1-p.sit)*(1-p.pull):0;
  const pad=keeper?p.pad:0,high=keeper?p.glove:0,low=keeper?p.crouch:0;
  const sink=max(abs(pad),low),drop=.36*sink;
  const q=p.shot,slap=q?.kind==='slap';
  const load=q?1-Nordic.ease(q.t/q.delay):0;
  const wind=q?(slap?q.charge*load:0):Nordic.ease(p.held/.72);
  const after=q?.sent?q.t-q.delay:0;
  const follow=Nordic.ease(after/.19)*(1-Nordic.ease((after-.24)/.36))*(slap?1:q?.kind==='pass'?.36:.57);
  const wrist=q&&!q.sent&&!slap?sin(PI*q.t/q.delay):0;
  const twist=wind*.69-follow*.78+wrist*.26;
  const hipY=1.01-.105*move-.175*coil-.50*sit-.18*open-.12*Number(!f)-drop+.016*cos(now*3)*(1-shape);
  const lean=.092*(1-shape)+move*.32+.28*coil+1.26*camel+.23*Number(!f)+.48*open;
  body.position.set(swing*.11+.23*high+.13*pad,hipY-.09*wrist,-.12*wind+.12*follow);
  body.rotation.set(lean+.16*wrist-.09*wind,.15*swing+twist,-.32*p.lean*(1-shape)-.4*high-.25*pad+coil*.26*j.foot*j.edge);
  head.rotation.y=-twist*.7+.82*back*(1-shape);head.rotation.x=-lean*.76;tail.rotation.x=.42+move*.89+.18*sin(5*now);
  let grip,tip;
  if(!f){
   if(keeper){
    grip=new V(-.49+.72*min(0,high),hipY+.075+.42*max(0,-high),.36);
    tip=new V(-.33+.62*min(0,high),.075+max(0,-high)*.52,.76);
   }else{
    // Transform the puck into the skater's frame. The inside edge of the
    // blade sweeps through this point at release, then rises across the body.
    const onBlade=g.puck.owner===i;
    const contact=onBlade?new V(g.puck.x-p.x,0,g.puck.z-p.z).applyAxisAngle(upAxis,-p.face):new V(0,0,.91);
    const reach=.30+.33*p.poke;
    tip=new V(contact.x+.24+1.01*wind-.71*follow+.16*wrist,
     .079+1.38*wind*wind+.98*follow,
     contact.z-.12-1.39*wind+.34*follow+p.poke*.62);
    grip=new V(-.2+.47*wind-.19*follow,hipY+.38+.25*wind+.13*follow-.14*wrist,
     reach-.27*wind+.31*follow);
    // Keep the shaft at a consistent length through the backswing.
    const axis=grip.clone().sub(tip).normalize();
    grip.copy(tip).addScaledVector(axis,1.39);
   }
   const axis=grip.clone().sub(tip).normalize();
   fit(shaft,grip.clone().addScaledVector(axis,.09),tip);
   fit(tape,grip.clone().addScaledVector(axis,.095),grip.clone().lerp(tip,.12));
   const toe=new V(keeper?.56:-.5,.018,.055).applyAxisAngle(upAxis,twist*.8);
   fit(blade,tip,tip.clone().add(toe));
  }
  for(let k=0;k<2;k++){
   const side=k*2-1,limb=arms[k];
   const hip=body.position.clone().add(new V(side*.115,0,0));
   const shoulder=new V(side*.236,.485,0).applyQuaternion(body.quaternion).add(body.position);
   const off=.5-.5*side*cos(cycle);
   let foot=new V(side*(.15+off*.36*move),.104*move*(1-.87*back)*max(0,-side*sin(cycle)),side*.34*swing);
   let hand=new V(side*(.56+.15*move),hipY+.26+.14*cos(now*2+side),-side*swing*.49);
   if(flight){
    const support=-side===j.foot;
    foot.set(side*.13,support?0:j.pick?.046:.22,support?.07:j.pick?-.48:sin(PI*p.elapsed/.48)*.38);
    if(p.jump===4&&!support)foot.x=side*.36;
    if(p.jump===2&&!support){foot.x=-.076;foot.z=.23}
    if(p.jump===5&&!support)foot.y+=.2*coil;
    if((p.jump===1||p.jump===5)&&!support)foot.z=.52*sin(p.elapsed*5);
    foot.lerp(new V(-side*.073,side<0?.22:.06,side*.10),tight);
    hand.set(side*.86,hipY+.43,side*coil*.32);
    foot.lerp(new V(.08*side,side>0?.09:0,0),Nordic.ease((rise-.68)/.32));
    hand.lerp(new V(-side*.09,hipY+.42+side*.072,.22),tight);
   }else if(land){
    foot.set(side*.1,side>0?.4*open:0,side>0?-.79*open:0);hand.set(side*.91,hipY+.49,-.1);
   }else if(shape){
    const support=new V(.065,0,0);
    if(side===-1){
     // Sweep the extended skate in towards the supporting shin.
     const angle=(1-p.pull)*1.49;
     const leg=.83-.54*p.pull;
     support.set(-.14,max(.105,hipY-.195-leg*cos(angle)),.019+leg*sin(angle));
     support.lerp(new V(-.13,hipY-.24,-.805),camel);
    }
    foot.lerp(support,shape);
    const lift=p.arms,arc=sin(PI*lift);
    const hands=new V(side*(.101+.10*arc),hipY+.405+.775*lift,.265+.18*arc-.23*lift);
    hands.lerp(new V(side*.81,hipY+.19,.31),camel);
    hand.lerp(hands,shape);
   }
   if(!f){
    hand=side<0?grip:grip.clone().lerp(tip,.31+.065*wind+.026*follow);
    if(keeper){
     foot.set(side*(.35+.37*sink+.54*max(0,pad*side)),0,.045);
     if(side>0)hand.set(.53+.72*max(0,high),hipY+.16+.36*max(0,high),.4);
    }else{
     foot.x+=side*(wind+.32*follow)*.17;
     foot.z+=side*(wind-follow)*.14;
    }
   }
   const point=side===-1?-.92*shape*(1-p.pull)+1.84*camel:0;
   limb.skate.rotation.set(flight&&j.pick&&-side!==j.foot?.32:point,side*(.09+.22*off*move)*(1-2*back),0);
   limb.pose(hip,shoulder,foot,hand,.093+move*.104+coil*.11+sit*.22+drop*.6,keeper,sink,shape);
   const pt=new V(foot.x,.013,foot.z).applyAxisAngle(upAxis,p.face).add(base.position);
   if(!preview&&foot.y+p.y<.07){
    if(prev[k]&&prev[k].distanceTo(pt)<1&&prev[k].distanceTo(pt)>.01){
     data.set(prev[k].toArray(),cursor*6);data.set(pt.toArray(),cursor*6+3);
     cursor=(cursor+1)%800;coords.needsUpdate=true;
    }
    prev[k]=pt;
   }else prev[k]=null;
  }
 }};
}
const cast=[makePlayer(0),makePlayer(1)];
const flakes=new T.BufferGeometry();flakes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:2400},()=>random()*44-22),3));
const flurry=at(new T.Points(flakes,new T.PointsMaterial({color:white,size:.04,opacity:.77,transparent:true,depthWrite:false})),rink);
let lastView,focus=new V(),distance=0;
function paintLake(g,now,preview,delta){
 cast.forEach((actor,i)=>actor.pose(g,g.p[i],now,preview));
 goals[0].visible=!g.figure;goals[1].visible=g.duel;
 const o=g.puck,a=g.p[0],b=g.p[1];
 puck.visible=puckShadow.visible=!g.figure&&(!g.waiting||g.lastGoal);
 pin.visible=!g.figure&&!g.waiting;
 pin.scale.setScalar(g.collect?1.3+.24*sin(now*6):1);
 const shooter=g.p[o.owner];
 lockMark.visible=!!shooter?.target&&!g.figure;
 if(lockMark.visible){
  const t=Lake.targetPoint(g,shooter);
  lockMark.position.set(t.x,t.y??.09,t.z);
  lockMark.scale.setScalar(t.y===undefined?2.2:1);
 }
 puck.position.set(o.x,o.y,o.z);puckShadow.position.set(o.x,.013,o.z);pin.position.set(o.x,.019,o.z);
 aimLine.visible=!g.figure&&o.owner>=0&&!preview;
 if(aimLine.visible){
  const owner=g.p[o.owner];aimLine.position.set(owner.x,0,owner.z);aimLine.rotation.y=owner.aim;
 }
 flurry.position.y=8-now%21;flurry.rotation.y=.01*now;
 const aspect=camera.aspect;
 let x=a.x,z=a.z,d=preview?5.5:7.2;
 if(!preview&&g.figure&&!b){
  x+=a.vx*.135;z+=a.vz*.135;
 }
 if(b){x=(a.x+b.x)/2;z=(a.z+b.z)/2;d=preview?10:9+max(abs(b.x-a.x)/aspect,abs(b.z-a.z))*.98}
 if(!g.figure){
  const xs=g.p.map(p=>p.x).concat([o.x,Lake.goal]),zs=g.p.map(p=>p.z).concat(o.z);
  if(g.duel)xs.push(-Lake.goal);
  x=(min(...xs)+max(...xs))/2;z=(min(...zs)+max(...zs))/2;
  d=max(12,(max(...xs)-min(...xs)+6)*1.24/aspect,(max(...zs)-min(...zs)+7)*1.26);
  if(g.duel)d=max(d,24);
 }
 if(g.figure)d*=max(1,.82/aspect);
 const k=lastView!==g?1:1-Math.exp(-delta*5.5);lastView=g;
 focus.lerp(new V(x+36,g.figure?(preview?-.47:-.12):-1.1,z+13),k);
 distance+=(d-distance)*k;
 const elev=preview&&g.figure?.16:g.figure?(b?.68:.34+.52*Nordic.ease((z-3)/9)):.91;
 const yaw=preview&&g.figure?.54:0;
 camera.position.set(focus.x+distance*cos(elev)*sin(yaw),focus.y+distance*sin(elev),focus.z+distance*cos(elev)*cos(yaw));
 camera.fov=49;camera.updateProjectionMatrix();camera.lookAt(focus);lockMark.quaternion.copy(camera.quaternion);
 sky.position.copy(camera.position);peaks.position.copy(camera.position);
 sun.target.position.copy(focus);sun.position.copy(focus).add(new V(-28,59,-31));
 renderer.render(scene,camera);
}
