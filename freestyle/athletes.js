'use strict';
const visor=(()=>{
  const e=document.createElement('canvas');e.width=256;e.height=128;
  const c=e.getContext('2d'),g=c.createLinearGradient(0,0,0,128);
  ['#122558','#3255bb','#26c7fa','#fffcea','#ffbd21','#ec5029','#8e154d','#230c40'].forEach((s,i)=>g.addColorStop(i/7,s));
  c.fillStyle=g;c.fillRect(0,0,256,128);
  for(let j=0;j<2;j++){
    c.fillStyle=j?'#251857aa':'#8eb4f8';c.beginPath();c.moveTo(0,97);
    for(let x=0;x<275;x+=4)c.lineTo(x,63+7*sin(x*.23)+sin(x)*4+j*7);
    c.lineTo(256,105);c.fill();
  }
  const map=new T.CanvasTexture(e);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map});
})();
function skiGeo(){
  const pts=[],idx=[];
  const rings=[[-.96,.046,.05],[-.9,.075,.017],[-.62,.073,0],[0,.06,.012],[.8,.074,0],[.98,.083,.033],[1.07,.077,.096],[1.14,.048,.169],[1.16,.008,.193]];
  for(let i=0;i<rings.length;i++){
    const [z,w,y]=rings[i];
    for(const [a,b] of [[-1,0],[1,0],[1,1],[-1,1]])pts.push(a*w,y+b*.04,z);
    if(i)for(let k=0;k<4;k++){
      const a=(i-1)*4+k,b=(i-1)*4+(k+1)%4;
      idx.push(a,b,b+4,a,b+4,a+4);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
const blade=skiGeo(),up=new V(0,1,0),vec=new V();
function span(o,a,b){
  vec.subVectors(b,a);o.position.lerpVectors(a,b,.5);o.scale.y=vec.length();o.quaternion.setFromUnitVectors(up,vec.normalize());
}
function athlete(i){
  const main=i?blue:red,trim=i?0x02e0ed:yellow,accent=i?0x163791:0x941533;
  const root=group(scene),body=group(root),head=group(body,0,.688,.034),limbs=[];
  ball(body,main,0,.25,0,.264,.354,.17);
  ball(body,dark,0,.014,.002,.242,.15,.165);
  ball(body,white,0,.34,0,.277,.217,.182);
  ball(body,accent,0,.536,0,.214,.098,.182);
  for(const q of [-1,1]){
    const tag=box(body,label('0'+(i+1),'#f8fdff','#092044'),0,.345,.18*q,.26,.173,.014);
    if(q<0)tag.rotation.y=PI;
  }
  ball(head,dark,0,.021,0,.177,.19,.18);
  ball(head,main,0,.095,-.012,.208,.192,.214);
  ball(head,white,0,.127,-.013,.211,.177,.217);
  ball(head,trim,0,.15,-.018,.064,.16,.226);
  ball(head,dark,0,.046,.143,.205,.115,.116);
  ball(head,visor,0,.05,.159,.197,.099,.113);
  ball(head,dark,0,-.039,.209,.044,.036,.032);
  for(const s of [-1,1]){
    ball(head,dark,.173*s,.008,-.013,.047,.109,.094);
    box(head,main,s*.193,.05,.046,.022,.056,.183);
    const ski=group(root);
    const sm=new T.MeshStandardMaterial({color:dark,roughness:.36,side:T.DoubleSide});
    add(new T.Mesh(blade,sm),ski);
    for(const z of [-.73,.72]){
      box(ski,trim,0,.036,z,.144,.022,.29);
      box(ski,main,0,.049,z*.72,.135,.023,.21);
      box(ski,trim,0,-.012,z,.144,.017,.24);
      box(ski,main,0,-.012,z*.66,.132,.019,.23);
    }
    const boot=group(ski,0,.145,.012);
    box(boot,dark,0,-.039,.03,.168,.122,.347);
    ball(boot,main,0,.027,0,.09,.14,.108);
    for(const dy of [.008,.08])box(boot,trim,0,dy,.061,.187,.026,.122);
    for(const dz of [-.164,.22])box(boot,0x637481,0,-.052,dz,.122,.086,.091);
    const leg=tube(root,dark,0,0,0,.116,1,.12),calf=tube(root,main,0,0,0,.098,1,.098);
    const knee=ball(root,dark,0,0,0,.119,.123,.124);
    const upper=tube(root,main,0,0,0,.109,1,.105),fore=tube(root,accent,0,0,0,.087,1,.087);
    const hand=ball(root,dark,0,0,0,.091,.102,.108);
    const elbow=ball(root,main,0,0,0,.109,.11,.109);
    const shoulder=ball(root,main,0,0,0,.119,.136,.116);
    const pole=group(root);
    tube(pole,0x263856,0,-.531,0,.013,1.31,.013);
    tube(pole,trim,0,-.458,0,.017,.26,.017);
    tube(pole,dark,0,-1.11,0,.062,.022,.062);
    tube(pole,trim,0,.093,0,.03,.04,.03);
    limbs.push({s,ski,leg,calf,knee,upper,fore,hand,elbow,shoulder,pole});
  }
  const shadow=ball(scene,new T.MeshBasicMaterial({color:0x284b84,transparent:true,depthWrite:false,opacity:.27}),0,0,0,.49,.022,1.17);
  const spray=add(new T.InstancedMesh(new T.IcosahedronGeometry(1),material(white),38),root);
  spray.frustumCulled=false;
  return {root,limbs,body,head,shadow,spray};
}
const skiers=[athlete(0),athlete(1)];
function figure(sk,lean,bend,pose,grab,spread,drive,air,fall=0){
  const {limbs,body,head}=sk;
  const wide=pose==='Spread eagle'?spread:0,split=pose==='Daffy'?spread:0,cross=pose==='Cross'?spread:0;
  const twist=pose.endsWith('twister')?(pose[0]==='L'?-1:1)*spread:0;
  const crouch=bend*.255;
  body.position.set(.126*lean,.945-crouch,-.059-.158*bend);
  body.rotation.set(.262+.43*bend-.24*wide,-lean*.36-.62*twist,-lean*.29);
  head.rotation.set(-body.rotation.x*.78,lean*.25,lean*.21);
  for(const {s,ski,knee,leg,calf,upper,fore,elbow,hand,pole,shoulder} of limbs){
    const grabSide=grab===s||grab===2?spread:0;
    const hip=new V(.135*s,0,0).applyQuaternion(body.quaternion).add(body.position);
    const boot=new V(s*(.146+.64*wide+.12*air+.25*fall)+.25*twist,
      .17+.33*wide+.255*split+.25*grabSide+.075*cross,s*.61*split+s*.12*air+.065*lean*s);
    const dist=boot.distanceTo(hip);
    knee.position.lerpVectors(hip,boot,.5).add(new V(.042*s-.09*lean,.034,sqrt(max(.012,.188-dist*dist*.25))));
    span(leg,hip,knee.position);span(calf,knee.position,boot);
    ski.rotation.set(-s*(1.05*split+.21*grabSide)+.14*air,
      .74*twist+s*(.27*wide-.6*cross+.52*fall),s*(.67*wide+.19*air)-lean*.15,'YXZ');
    ski.position.copy(boot).add(vec.set(0,-.145,-.012).applyQuaternion(ski.quaternion));
    shoulder.position.set(s*.235,.46,0).applyQuaternion(body.quaternion).add(body.position);
    const rhythm=drive*s,reach=air*(1-grabSide);
    hand.position.copy(shoulder.position).add(new V(s*(.21+.42*reach-.18*grabSide),
      -.36+.46*reach+.095*rhythm-.22*grabSide,.34-.31*reach+.17*rhythm));
    hand.position.lerp(boot.clone().add(vec.set(s*.05,.078,.12)),grabSide*.86);
    elbow.position.lerpVectors(shoulder.position,hand.position,.52).add(new V(s*.066,-.109*(1-grabSide),-.154));
    span(upper,shoulder.position,elbow.position);span(fore,elbow.position,hand.position);
    pole.position.copy(hand.position);
    pole.rotation.set(max(.07,Math.acos(M.clamp((hand.position.y-.018)/1.176)))+.34*(1-rhythm)+.53*air,0,s*(.22+.72*reach),'YXZ');
  }
}
function place(p,t){
  const sk=skiers[p.i],{root,spray,shadow}=sk, f=p.air, x=M.lane(p.i)+p.x,z=zOf(p.d);
  const y=M.height(p),g=M.snow(p.d,p.x),delta=(M.snow(p.d-.65,p.x)-M.snow(p.d+.65,p.x))/(1.3*M.cs);
  const air=f?M.smooth(f.t/.23)*M.smooth((f.duration-f.t)/.36):0;
  const fall=p.end==='crash'?M.smooth(p.slide/.39):0;
  const lean=p.dir*p.edge,beat=sin(p.d*PI/4.83),turn=-p.vx*.146-lean*.26;
  const progress=f&&f.started>=0?M.smooth((f.t-f.started)/(f.duration-f.started-.19)):0;
  const pose=f?air*(f.landing?1-M.smooth((f.t-f.landing)/.25):1):0;
  const spin=f?.spin||0,flip=f?.flip||0;
  const extra=f?.second?M.smooth((f.t-f.second)/(f.duration-f.second-.16)):0;
  const spinAngle=Math.sign(spin)*(progress+extra)*PI*2;
  const pitch=f?M.slope-(.81-.5*f.t/f.duration)*air:Math.atan(delta);
  root.rotation.set(pitch,PI+turn-spinAngle,p.wobble*sin(t*23)*.55+fall*1.43,'YXZ');
  root.rotateZ((f?.cork||0)*air*.93);
  root.rotateX(flip*progress*PI*2);
  root.position.set(x,y+.025,z);
  if(air||fall)root.position.add(vec.set(0,.91*air+.22*fall,0)).sub(new V(0,.91*(air+fall),0).applyQuaternion(root.quaternion));
  const compress=M.clamp(.32+M.clamp(g-M.base(p.d),0,.46)*.78+p.sink*1.35+air*(.24+.34*!!flip));
  figure(sk,-lean,compress,f?.pose||'',f?.grab||0,pose,beat,air,fall);
  shadow.position.set(x+.21,g+.066,z);shadow.rotation.x=-Math.atan(delta);shadow.material.opacity=.28-.22*air;
  spray.visible=!f&&p.speed>2;
  if(spray.visible){
    for(let j=0;j<38;j++){
      const u=(j*.618+t*2.7)%1,force=.25+.63*p.edge+.68*fall+.65*p.sink;
      helper.position.set((j%2?1:-1)*(.18+u*(.4+sin(j)*.36))+u*lean*.98,u*(1-u)*force*2.58+.07,-u*1.72-.24);
      helper.scale.setScalar(.064*(1-u)*(.68+force));helper.rotation.set(0,j,0);helper.updateMatrix();
      spray.setMatrixAt(j,helper.matrix);
    }spray.instanceMatrix.needsUpdate=true;
  }
}
function chase(p,aspect){
  const f=p.air,high=f?M.smooth(f.t/.36)*M.smooth((f.duration-f.t)/.45):0;
  const x=M.lane(p.i)+p.x,z=zOf(p.d);
  // The finish camera looks back toward the arch as the skier glides away.
  if(p.end==='finish' && p.slide>.38){
    cam.position.set(x+1.64,M.base(p.d)+1.48,z-5.11);
    cam.lookAt(x,M.base(p.d)+1.21,z);
    cam.aspect=aspect;cam.fov=49;cam.updateProjectionMatrix();sky.position.copy(cam.position);
    return;
  }
  const main=M.base(p.d),rise=max(0,M.height(p)-main),y=main+rise*(.22+.54*M.smooth((rise-.46)/1.3)+.19*high);
  const w=aspect<.7?1.22:1;
  cam.position.set(M.lane(p.i)+p.x*.68,y+(4.91+high*.58)*w,z+(4.27+high*1.1)*w);
  cam.lookAt(x*.42+M.lane(p.i)*.58,y+.59+high*.42,z-1.46);
  cam.aspect=aspect;cam.fov=59+min(5,p.speed*.4);cam.updateProjectionMatrix();
  sky.position.copy(cam.position);
}
function showcase(t,aspect){
  const compact=aspect<.93,sk=skiers[0];
  skiers[1].root.visible=false;
  for(const a of skiers){a.shadow.visible=false;a.spray.visible=false}
  cam.position.set(3,16,9);cam.lookAt(-9,-14,-142);
  cam.fov=48;cam.aspect=aspect;cam.updateProjectionMatrix();sky.position.copy(cam.position);
  const scale=compact?min(.57,aspect*.98):min(.95,aspect*.67),offset=compact?aspect*.02:aspect*.623;
  sk.root.position.set(offset,(compact?.62:.05)+sin(t*1.2)*.034,-3.46).applyQuaternion(cam.quaternion).add(cam.position);
  sk.root.scale.setScalar(scale);
  sk.root.quaternion.copy(cam.quaternion);
  sk.root.rotateZ(.43+sin(t*.85)*.045);sk.root.rotateY(-.78+cos(t*.86)*.051);sk.root.rotateX(.13);
  sk.root.position.sub(new V(0,.65*scale,0).applyQuaternion(sk.root.quaternion));
  figure(sk,.21,.74,'Daffy',-1,1,.09,1);
}
