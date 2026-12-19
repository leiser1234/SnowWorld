'use strict';
// One encounter per descent. The runner stays on the forest side of the skier.
function makeYeti(){
 const root=group(),torso=group(root,0,1,0),head=group(torso,0,1.46,.2);
 const legs=[],arms=[],ice=0x81d6e6,blue=0x2c789c,fur=0xe6f6ff;
 shade(root,0,0,2.65,1.95);
 ball(torso,fur,0,.56,0,.86,.96,.63);
 ball(torso,0xb6e6f6,0,.43,.33,.62,.74,.39);
 ball(head,snow,0,.06,0,.75,.72,.61);
 ball(head,ice,0,.015,.335,.64,.51,.38);
 ball(head,navy,0,-.147,.673,.274,.142,.049);
 ball(head,0xf37583,0,-.207,.706,.15,.062,.019);
 ball(head,blue,0,.013,.72,.118,.074,.068);
 for(let d of [-1,1]){
  ball(head,ice,d*.67,.044,.014,.192,.233,.126);
  ball(head,navy,d*.222,.127,.678,.068,.085,.048);
  ball(head,snow,d*.21,.148,.717,.018,.025,.014);
  ball(head,0xff9c95,d*.395,-.014,.61,.106,.059,.038);
  ball(head,snow,d*.238,.257,.65,.143,.048,.042).rotation.z=d*.21;
  shape(head,'cone',snow,d*.182,-.14,.72,.052,.148,.05).rotation.x=PI;
  beam(head,blue,[d*.45,.49,0],[d*.747,.681,0],.131);
  shape(head,'cone',ice,d*.773,.785,0,.142,.398,.139).rotation.z=-d*.22;
  let arm=group(torso,d*.726,1,0),leg=group(root,d*.33,.95,0);
  arms.push(arm);legs.push(leg);
  ball(arm,fur,d*.111,-.491,0,.305,.72,.316);
  ball(arm,blue,d*.165,-1.135,.029,.227,.242,.215);
  ball(arm,ice,d*.18,-1.188,.213,.149,.155,.076);
  ball(leg,fur,0,-.31,0,.304,.559,.331);
  ball(leg,blue,0,-.779,.121,.312,.19,.427);
  for(let j=-1;j<=1;j++)ball(leg,ice,j*.157,-.788,.443,.094,.104,.14);
 }
 for(let i=0;i<13;i++){
  const a=i*PI*2/13;
  shape(torso,'cone',i%3?snow:fur,.73*Math.sin(a),.96,.56*Math.cos(a),.24,.64,.21).rotation.x=PI;
 }
 for(let i=-2;i<=2;i++)shape(head,'cone',snow,i*.17,.697-.04*i*i,0,.169,.37,.19).rotation.z=-.25;
 root.visible=false;
 return {root,torso,head,legs,arms,state:'waiting'};
}
const yeti=makeYeti();
function resetYeti(){
 Object.assign(yeti,{state:'waiting',age:0,stride:0,peak:0,slow:0,lastX:p.x,lastZ:p.z});
 yeti.root.visible=false;
}
// The runner stays on the side where it appeared, just outside the trail markers.
const yetiMargin=10.65;
const chaseFrustum=new T.Frustum(),chaseMatrix=new T.Matrix4(),yetiBounds=new T.Sphere(new V(),2.1);
function checkYetiView(){
 const y=yeti;
 if(mode!==4||y.state!=='fallingBack')return;
 const q=y.root.position;
 const ahead=(q.x-p.x)*Math.sin(heading)-(q.z-p.z)*Math.cos(heading);
 if(ahead>=0)return;
 yetiBounds.center.copy(q);yetiBounds.center.y+=1.45;
 chaseMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 if(!chaseFrustum.setFromProjectionMatrix(chaseMatrix).intersectsSphere(yetiBounds)){
  y.state='gone';y.root.visible=false;
 }
}
function runYeti(dt){
 const y=yeti,q=y.root.position;
 if(mode!==4||y.state==='gone'){y.root.visible=false;return}
 const [lo,hi]=skiBounds(p.z),left=p.x-lo,right=hi-p.x,side=left<right?-1:1;
 if(y.state==='waiting'){
  if(!skiState.running||p.z>=-84||speed<3||Math.min(left,right)>26||Math.abs(p.x-trailX(p.z))<18)return;
  Object.assign(y,{state:'chasing',side,age:0,lastX:p.x,lastZ:p.z,peak:speed});
  q.set(p.x+side*7.4,0,p.z+3);
  y.root.visible=true;toast('Yeti in the trees!');tone(138,.53,299);
 }
 y.age+=dt;
 const prevX=q.x,prevZ=q.z;
 if(y.state==='chasing'){
  y.peak=Math.max(y.peak,speed);
  y.slow=speed<Math.max(3,y.peak*.58)?y.slow+dt:0;
  if(skiState.tuckTime>=3-1e-8){
   y.state='fallingBack';y.age=0;
   y.vx=speed*Math.sin(heading);y.vz=-speed*Math.cos(heading);
  }else if(skiState.stuck||skiState.done||skiState.stopping||speed<1.2||y.slow>.36||p.z>=-84){
   y.state='leaving';y.age=0;
  }else{
   const forward=Math.sin(heading),downhill=-Math.cos(heading);
   const goalX=p.x+y.side*(3.2+.2*Math.sin(y.age*3))+forward*1.7;
   // Give the runner more lead as the skier returns to the piste so it stays in frame.
   const gap=y.side*(p.x-trailX(p.z));
   const lead=2.45+smooth((14-gap)/14)*clamp(14/camera.aspect,8,20);
   const goalZ=p.z+downhill*lead-y.side*forward*1.52;
   // Match the user's pace and spring toward a spot by the outside shoulder.
   q.x=mix(q.x+p.x-y.lastX,goalX,1-Math.exp(-dt*4));
   q.z=mix(q.z+p.z-y.lastZ,goalZ,1-Math.exp(-dt*4));
   y.root.rotation.y=PI-heading;
   y.torso.rotation.y=-y.side*1.09;
   y.head.rotation.y=-y.side*1.13;
  }
 }
 if(y.state==='fallingBack'){
  // Keep the last direction of travel and shed speed, without turning toward the woods.
  const decay=Math.exp(-dt*1.65);
  y.vx*=decay;y.vz*=decay;
  q.x+=y.vx*dt;q.z+=y.vz*dt;
  y.torso.rotation.y*=decay;y.head.rotation.y*=decay;
 }
 if(y.state==='leaving'){
  q.x+=y.side*dt*13;q.z+=dt*3;
  y.root.rotation.y=Math.atan2(y.side*13,3);
  y.torso.rotation.y*=Math.exp(-12*dt);y.head.rotation.y*=Math.exp(-12*dt);
  const edges=skiBounds(q.z);
  if(q.x<edges[0]||q.x>edges[1]||y.age>6){
   burst(q.x,q.y+.8,q.z,24);y.root.visible=false;y.state='gone';return;
  }
 }
 const edge=trailX(q.z)+y.side*yetiMargin;
 if(y.side*(q.x-edge)<0)q.x=edge;
 y.lastX=p.x;y.lastZ=p.z;
 q.y=skiHeight(q.x,q.z);
 const motion=y.state==='fallingBack'?Math.exp(-1.3*y.age):1;
 y.stride+=dt*motion*(10+Math.min(11,dist(q.x-prevX,q.z-prevZ)/dt*.53));
 const pace=Math.sin(y.stride)*motion;
 y.torso.position.y=1+.115*Math.abs(pace);
 y.torso.rotation.z=pace*.084;
 y.head.rotation.z=-pace*.13;
 for(let i=0;i<2;i++){
  const phase=pace*(i?-1:1);
  y.legs[i].rotation.x=phase*.82;
  y.arms[i].rotation.x=-phase*.93-.22;
  y.arms[i].rotation.z=(i?1:-1)*.43;
 }
 if(rand()<dt*9*motion)burst(q.x,q.y+.13,q.z,3);
}
