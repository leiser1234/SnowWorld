'use strict';
// Distances are in metres. Join the meadow's northern edge at z = -84.
const runStart=-1200,startFlag=runStart+17,ridgeZ=-62,runEnd=-6,runSpan=runEnd-runStart;
function trailX(z){
 const u=clamp((z-runStart)/(ridgeZ-runStart),0,1);
 return -16+95*Math.sin(2*PI*u)**3;
}
function alpineHeight(x,z){
 const s=Math.max(0,-84-z),d=Math.abs(x-trailX(z));
 const h=21+.295*s+5.4*(1-Math.cos(s*.022))+.96*(1-Math.cos(s*.052));
 const banks=smooth((d-9)/24)*(1.2+1.05*Math.sin(x*.28)*Math.sin(z*.16))+
  smooth((d-42)/76)*(21+9*Math.sin(x*.09+z*.066));
 return mix(land(x,-84),h+banks,smooth(s/38));
}
function skiHeight(x,z){return z< -84?alpineHeight(x,z):floorAt(x,z)}
const route=new Float32Array(runSpan+1);
for(let i=1;i<=runSpan;i++){
 const z=runStart+i,a=trailX(z-1),b=trailX(z);
 route[i]=route[i-1]+dist(1,b-a,skiHeight(b,z)-skiHeight(a,z-1));
}
const skiDefaults={running:false,stuck:null,done:false,air:0,vertical:0,stroke:0,
 courseLocked:false,carve:0,tuckTime:0,turn:0,lean:0,wedge:0,tuck:0,elapsed:0,slip:0,stopping:false,stopSide:1,edge:0};
const skiState={...skiDefaults};
const skiChunks=[],forest=[],trackMaterial=new T.MeshLambertMaterial({vertexColors:true});
const treeBins=new Map();
function addPine(x,z,h){
 const y=alpineHeight(x,z);
 const obstacle={x,z,r:.33+h*.043,h,tree:true};
 forest.push(obstacle);
 const id=Math.floor(z/8);
 if(!treeBins.has(id))treeBins.set(id,[]);
 treeBins.get(id).push(obstacle);
 obstacle.y=y;obstacle.parts=[];return obstacle;
}
let pineSeed=6241;
function treeDraw(){pineSeed=pineSeed*16807%2147483647;return pineSeed/2147483647}
function snowSection(from,to){
 const tile=group(),rows=Math.ceil((to-from)*.75),cols=128;
 const g=new T.PlaneGeometry(1,1,cols,rows),a=g.attributes.position;
 const rgb=new T.BufferAttribute(new Float32Array(a.count*3),3);
 for(let j=0;j<=rows;j++){
  let z=mix(from,to,j/rows),center=trailX(z);
  for(let i=0;i<=cols;i++){
   const u=(i-cols/2)/(cols/2),x=center+u*(42+95*u*u),k=j*(cols+1)+i;
   a.setXYZ(k,x,alpineHeight(x,z),z);
   let d=Math.abs(x-center),bump=smooth((d-8.6)/1.1)*(1-smooth((d-9.7)/1.3));
   let n=.006*Math.sin(x*4+z*.44);
   rgb.setXYZ(k,.886+n-bump*.20,.95+n-bump*.099,1);
  }
 }
 g.setAttribute('color',rgb);g.computeVertexNormals();
 const surface=new T.Mesh(g,trackMaterial);surface.receiveShadow=true;tile.add(surface);
 const trees=[];
 for(let side of [-1,1]){
  for(let z=from+1;z<to;z+=4.7+rand()*2){
   for(let n=0;n<7;n++){
    const tz=Math.min(to-.12,z+rand()*4),x=trailX(tz)+side*(11.8+n*8.35+rand()*5.7);
    if(tz> -124&&(x< -42||x>41))continue;
    // Alternating gaps near the piste, tapering to the original forest at the perimeter.
    const edge=smooth((Math.abs(x-trailX(tz))-15)/42);
    const height=(4.6+rand()*7.5)*mix(.64,1,edge);
    if(treeDraw()<.50+.50*edge)trees.push(addPine(x,tz,height));
   }
  }
 }
 // One draw per material for each clump of trees.
 const matrix=new T.Matrix4(),scale=new V(),center=new V(),rotation=new T.Quaternion();
 for(let k=-1;k<2;k++){
  const count=k<0?1:4;
  let m=new T.InstancedMesh(k<0?geo.tube:geo.pine,mat([wood,0x195d5b,snow][k+1]),trees.length*count);
  let idx=0;
  for(let tree of trees){
   let {x,y,z,h}=tree;
   tree.parts.push({mesh:m,start:idx,count});
   for(let j=0;j<count;j++){
    let r=h*(k<0?.043:(.218-j*.037)*(k?.96:1));
    let height=h*(k<0?.52:(.38-j*.033)*(k?.9:1));
    // Leave clearance for the skier under the lowest boughs.
    const lift=Math.max(0,2.38-h*.21);
    if(k<0)height+=lift;
    let up=k<0?.18+lift/(2*h):.4+j*.16+(k?.06:0)+lift/h;
    matrix.compose(center.set(x,y+h*up,z),rotation,scale.set(r,height,r));
    m.setMatrixAt(idx++,matrix);
   }
  }
  m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();tile.add(m);
 }
 const poles=group(tile);
 for(let z=Math.ceil(from/16)*16;z<to;z+=16){
  if(z<runStart)continue;
  for(let s of [-1,1]){
   let x=trailX(z)+s*9.3,y=alpineHeight(x,z);
   tube(poles,navy,x,y+.8,z,.046,1.9);
   box(poles,s===1?red:teal,x,y+1.48,z,.19,.62,.19);
   box(poles,snow,x,y+1.49,z,.196,.13,.196);
  }
 }
 skiChunks.push({tile,from,to});
}
for(let z=-1260;z< -84;z+=84)snowSection(z,z+84);
// Temporarily hide only the instanced pines between the skier and the camera.
const hiddenTrees=new Set();
function clearSkiView(){
 const next=new Set(),cam=camera.position;
 if(mode===4){
  let dx=cam.x-p.x,dz=cam.z-p.z;
  const span=dx*dx+dz*dz;
  for(let i=Math.floor((p.z-11)/8);i<=Math.floor((p.z+11)/8);i++){
   for(let t of treeBins.get(i)||[]){
    const f=((t.x-p.x)*dx+(t.z-p.z)*dz)/span;
    if(f<.01||f>1.34)continue;
    const u=Math.min(f,1);
    if(dist(t.x-p.x-u*dx,t.z-p.z-u*dz)<t.h*.207+.52)next.add(t);
   }
  }
 }
 function toggle(tree,hide){
  for(let part of tree.parts){
   const {mesh,start,count}=part;
   const a=mesh.instanceMatrix;
   if(!part.heights)part.heights=Array.from({length:count},(_,i)=>a.array[16*(start+i)+13]);
   for(let j=0;j<count;j++)a.array[16*(start+j)+13]=hide?-1000:part.heights[j];
   a.needsUpdate=true;
  }
 }
 for(let t of hiddenTrees)if(!next.has(t)){toggle(t,false);hiddenTrees.delete(t)}
 for(let t of next)if(!hiddenTrees.has(t)){toggle(t,true);hiddenTrees.add(t)}
}
function trailArch(z,label,color){
 const x=trailX(z),y=skiHeight(x,z);
 for(let side of [-1,1]){
  box(scene,wood,x+side*6,y+2.7,z,.29,5.75,.29);
  box(scene,snow,x+side*6,y+5.6,z,.45,.18,.42);
  box(scene,color,x+side*6,y+1,z,.5,2.1,.5);
 }
 box(scene,color,x,y+4.95,z,12.12,1.12,.23);
 box(scene,snow,x,y+5.55,z,12.3,.14,.3);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=96;
 let ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.font='bold 62px sans-serif';
 ctx.textAlign='center';ctx.fillText(label,512,71);
 const sign=new T.Mesh(new T.PlaneGeometry(11.6,1.08),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true}));
 at(sign,scene,x,y+4.95,z-.126);sign.rotation.y=PI;
}
trailArch(startFlag,'◆   HACKSAW RIDGE   ◆',teal);
trailArch(-70,'PINE RIDGE    •    SLED HILL',red);
const skis=group(player),blades=[],poles=[];
for(let d of [-1,1]){
 let ski=group(skis,d*.24,.05,0);blades.push(ski);
 box(ski,navy,0,0,0,.159,.073,2.08);
 box(ski,teal,0,.042,0,.156,.041,2.08);
 box(ski,gold,0,.082,-1.11,.152,.077,.244).rotation.x=.42;
 box(ski,gold,0,.07,.86,.157,.028,.085);
 box(ski,red,0,.087,.13,.178,.128,.46);
 let pole=group(arms[d===1?1:0],d*.095,-.552,0);poles.push(pole);
 tube(pole,navy,0,-.57,0,.023,1.46);tube(pole,red,0,-1.17,0,.093,.033);
 tube(pole,teal,0,.05,0,.044,.32);
}
// A pair of short-lived ribbons follows the exact contact points of the skis.
const trace=new T.BufferGeometry(),trailPoints=new T.BufferAttribute(new Float32Array(6*3*2*640),3);
trace.setAttribute('position',trailPoints);trace.setDrawRange(0,0);
const grooves=new T.Mesh(trace,new T.MeshBasicMaterial({color:0x76a2be,transparent:true,opacity:.56,side:T.DoubleSide,depthWrite:false}));
grooves.frustumCulled=false;scene.add(grooves);
let previousPrint=null,printIndex=0;
function leaveGrooves(){
 if(skiState.air>0){previousPrint=null;return}
 if(previousPrint&&dist(previousPrint.x-p.x,previousPrint.z-p.z)<.31)return;
 let corners=[];
 // A sideways skid scrapes a broad patch instead of two straight grooves.
 const skid=Math.max(smooth(skiState.edge),.33*skiState.carve);
 const outside=.31+.75*skid,inside=.16*(1-skid);
 for(let offset of [-outside,-inside,inside,outside]){
  let x=p.x+Math.cos(heading)*offset,z=p.z+Math.sin(heading)*offset;
  corners.push([x,skiHeight(x,z)+.048,z]);
 }
 if(previousPrint){
  let idx=printIndex%640*12;
  for(let j of [0,2]){
   const a=previousPrint.corners,b=corners;
   for(let v of [a[j],a[j+1],b[j],b[j],b[j+1],a[j+1]])trailPoints.setXYZ(idx++,...v);
  }
  trace.setDrawRange(0,Math.min(++printIndex,640)*12);trailPoints.needsUpdate=true;
 }
 previousPrint={x:p.x,z:p.z,corners};
}
function summit(){
 Object.assign(skiState,skiDefaults);
 p.set(-16,skiHeight(-16,runStart),runStart);
 speed=peak=0;yaw=heading=PI;pitch=-.38;previousPrint=null;printIndex=0;trace.setDrawRange(0,0);
 expiry=0;resetMountain();hints();
}
function skiHints(){
 const restart=['Restart','Restart'];
 if(skiState.done)return [['B','Sled from ridge'],restart];
 if(skiState.stuck)return [[padUI?'◀ / ▶':'A / D','Step around tree'],restart];
 if(skiState.stopping)return speed>0?[['L','Hockey stop'],restart]:[['LZ','Push to resume'],restart];
 return [['LZ','Push'],['RZ','Tuck'],['R','Pizza'],['B','Jump'],['Y','Sharp turn'],['L','Hockey stop'],restart];
}
function skiInfo(){
 const s=skiState,t=clamp(p.z-runStart,0,runSpan),remaining=route[runSpan]-route[Math.floor(t)];
 const label=s.done?'Pine Hollow · Finish':s.stuck?'Step sideways to clear':!s.running?'Pole push to start':s.stopping?(speed?'Hockey stop':'Stopped'):speed<.3?'Pole push to resume':s.air>0?'Jump':s.carve>.35?'Sharp turn':s.wedge>.4?'Pizza':s.tuck>.45?'Tuck':p.z>=runEnd?'Gliding · Pine Hollow':p.z>=ridgeZ?'Sled hill':Math.abs(p.x-trailX(p.z))>10?'Off trail':'Hacksaw Ridge';
 return [p.z>=runEnd?label:label+'  ·  '+Math.ceil(remaining)+' m',1-remaining/route[runSpan]];
}
function skiAction(k){
 let s=skiState;
 if(k==='A'){changeGear();return}
 if(k==='R3'){changeCourse();return}
 if(k==='Restart'){summit();return}
 if(s.done){if(k==='B')select(2);return}
 if(s.stuck){
  if(k==='Previous'||k==='Next'||k==='left'||k==='right'){
   const side=k==='Previous'||k==='left'?1:-1;
   for(let step=1.55;step<=4;step+=.4){
    let x=p.x+step*side;
    if(cfg.trees&&forest.some(t=>dist(x-t.x,p.z-t.z)<t.r+.23)||p.z>=-72&&blocked(x,p.z,.46))continue;
    p.x=x;s.stuck=null;previousPrint=null;s.turn=s.slip=0;heading=yaw=PI;speed=1.8;hints();break;
   }
  }
  return;
 }
 if(k==='L'&&s.running&&!s.stopping){
  s.stopSide=s.turn<0?-1:1;
  s.stopping=true;s.stroke=s.turn=s.carve=0;
  if(!s.air)burst(p.x,p.y+.08,p.z,12);
  tone(330,.28,85);hints();return;
 }
 if(k==='LZ'&&s.stroke<=0&&s.air===0){
  if(s.stopping&&speed>0)return;
  s.stopping=false;hints();
  s.running=true;s.stroke=.69;speed=Math.max(speed,Math.min(skiLimit(),speed+3.4));
  tone(185,.14,80);burst(p.x,p.y,p.z,7);
 }
 if(k==='B'&&s.running&&!s.stopping&&s.air===0&&speed>0){
  // Height = v² / (2g). Each model's rated launch velocity is at 20 m/s.
  s.vertical=gear().jump*Math.sqrt(speed/20);s.air=.0001;tone(230,.18,395);
 }
}
function treeContact(t,dx,dz){
 let rx=p.x-t.x,rz=p.z-t.z;
 if(rx*rx+rz*rz>=t.r*t.r||rx*dx+rz*dz>=0)return false;
 const lateral=rx*dz-rz*dx;
 if(Math.abs(lateral)<.53*t.r){
  skiState.stuck=t;speed=skiState.slip=0;skiState.stopping=false;
  p.x=t.x-dx*(t.r+.07);p.z=t.z-dz*(t.r+.07);
  skiState.air=skiState.vertical=0;hints();tone(84,.26,38);
 }else{
  const side=Math.sign(lateral);
  speed*=.79;
  p.x=t.x+dz*side*(t.r+.14);p.z=t.z-dx*side*(t.r+.14);
  skiState.turn-=side*.13;tone(126,.13,59);
 }
 previousPrint=null;burst(p.x,p.y+.45,p.z,16);return true;
}
function skiCameraPitch(){
 // Look down the steeper stretch, then level the view over the meadow.
 const hill=smooth((p.z+79)/27)*(1-smooth((p.z+39)/38));
 return pitch+.14*smooth((p.z+110)/34)-.31*hill+.08*smooth((p.z+24)/30);
}
// The controls rotate the skis. Only the outer playable perimeter can steer them back.
function skiBounds(z){
 const blend=smooth((z+220)/136);
 const center=trailX(z);
 return [mix(center-64,-34,blend),mix(center+64,34,blend)];
}
function skiTurn(dt,input){
 const s=skiState;
 if(s.stopping||s.air>0)return;
 const response=1-Math.exp(-dt*(13+15*s.carve));
 const rate=(1.65-.022*speed)*(1+1.36*s.carve)*(1-.28*s.tuck)*mix(gear().turn,gear().woodsTurn,powder());
 s.turn=mix(s.turn,input*rate,response);
 if(Math.abs(s.turn)<.0001)s.turn=0;
 heading+=s.turn*dt;
 const sides=skiBounds(p.z);
 const near=skiBounds(p.z-1),far=skiBounds(p.z+1);
 for(let i=0;i<2;i++){
  const sign=i?1:-1;
  const distance=sign*(sides[i]-p.x);
  if(distance>=12)continue;
  // Account for the angle of a curving boundary when travelling along its edge.
  const tangent=(far[i]-near[i])*.5;
  const inward=Math.atan(tangent)-sign*.54;
  const target=PI-inward;
  const error=Math.atan2(Math.sin(target-heading),Math.cos(target-heading));
  const outward=sign*(Math.sin(heading)+Math.cos(heading)*tangent);
  if(outward>-.25)heading+=error*(1-Math.exp(-dt*6*smooth(1-distance/12)));
 }
}
function skiStep(dt,input){
 const s=skiState;
 s.stroke=Math.max(0,s.stroke-dt);
 if(s.stuck?.tree&&!cfg.trees){s.stuck=null;hints()}
 const edging=s.stopping&&s.air===0;
 const braking=!s.stopping&&down('R','KeyR'),tucking=!s.stopping&&!braking&&down('RZ','KeyX');
 s.tuckTime=tucking&&s.running&&!s.stuck&&!s.done?s.tuckTime+dt:0;
 const sharp=down(skiProfile.classic?'B':'Y','ShiftLeft')||keys.has('ShiftRight');
 const bite=sharp&&!s.stopping&&!s.air&&!s.stuck&&speed>.1?Math.min(1,Math.abs(input)*2):0;
 s.carve=mix(s.carve,bite,1-Math.exp(-dt*17));
 s.wedge=mix(s.wedge,braking?1:0,dt*(edging?24:11));
 s.tuck=mix(s.tuck,tucking?1:0,dt*9);
 s.edge=clamp(s.edge+dt*(edging?3.8:-4.8),0,1);
 if(!s.running||s.done||s.stuck){
  s.lean=mix(s.lean,0,dt*8);return;
 }
 const z=p.z,x=p.x;
 if(z<runEnd)s.elapsed+=dt;
 if(edging&&speed===0){
  s.slip=0;s.lean=mix(s.lean,0,dt*8);return;
 }
 skiTurn(dt,input);
 s.lean=mix(s.lean,edging?0:input,dt*6);
 const dx=Math.sin(heading),dz=-Math.cos(heading);
 // Resolve local gravity into forward motion and damped sideways slip.
 // Use the underlying terrain, so carving grooves cannot steer the next frame.
 const gx=(land(x-.4,z)-land(x+.4,z))/.8;
 const gz=(land(x,z-.4)-land(x,z+.4))/.8;
 const slope=gx*dx+gz*dz,grade=1/Math.sqrt(1+slope*slope);
 const across=gx*(-dz)+gz*dx;
 const glide=smooth((z+12)/18);
 const rough=powder(),model=gear();
 const drag=mix((.38+.0063*speed**2*(1-.54*s.tuck))*mix(model.drag,model.woodsDrag,rough),
  1.58+.028*speed**2*(1-.15*s.tuck),glide);
 const excess=Math.max(0,speed-skiLimit());
 const resistance=drag+s.wedge*7.6+Math.abs(input)*.4+rough*model.plow+excess*.85+s.carve*speed*.42;
 if(s.air<=0){
  const sideForce=9.81*across/(1+gx*gx+gz*gz);
  const grip=2.9+3*s.wedge+12*s.edge+6*s.carve;
  s.slip=mix(s.slip,edging?0:sideForce/grip,1-Math.exp(-grip*dt));
 }
 const stopDrag=(16+.88*speed)*smooth(s.edge);
 const accel=s.air>0?-.34:9.81*slope*grade-resistance-stopDrag;
 speed=clamp(speed+dt*accel,0,Math.max(skiLimit(),speed-10*dt));
 peak=Math.max(peak,speed);
 if(edging&&speed<=.06){
  speed=s.slip=0;hints();tone(110,.16,52);
  if(z<runEnd)return;
 }
 const vx=dx*speed*grade-dz*s.slip,vz=dz*speed*grade+dx*s.slip;
 const travel=dist(vx,vz),moveX=travel?vx/travel:dx,moveZ=travel?vz/travel:dz;
 p.z=clamp(z+vz*dt,runStart-28,62);
 if(p.z>=startFlag)s.courseLocked=true;
 const bounds=skiBounds(p.z);
 p.x=clamp(x+vx*dt,bounds[0],bounds[1]);
 if((edging||s.carve>.45)&&speed>0&&rand()<dt*(edging?30:14)){
  const side=(rand()-.5)*1.9;
  burst(p.x-dz*side,p.y+.13,p.z+dx*side,5);
 }
 if(s.air>0){
  s.air=Math.max(0,s.air+(s.vertical-4.905*dt)*dt);s.vertical-=9.81*dt;
  if(!s.air)burst(p.x,skiHeight(p.x,p.z),p.z,16);
 }
 if(cfg.trees)for(let i=Math.floor((p.z-2)/8);i<=Math.floor((p.z+2)/8);i++){
  if(treeBins.get(i)?.some(t=>treeContact(t,moveX,moveZ)))break;
 }
 if(p.z>=-72){
  if(!s.stuck)riderImpact(p.x,p.z,moveX,moveZ,travel,false);
  solids.some(o=>!o.man&&(cfg.trees||!o.tree)&&Math.abs(o.z-p.z)<o.r+.32&&treeContact({...o,r:o.r+.32},moveX,moveZ));
  if(!s.air&&!s.stuck&&speed>.05){
   const wide=smooth(s.edge);
   for(let side of [-1,1]){
    const width=.235+.23*wide;
    stamp(p.x+dz*width*side,p.z-dx*width*side,.183+.49*wide,-.21*travel*dt,1.65*travel*dt,-.08);
   }
  }
 }
 if(!draggingView)yaw=mix(yaw,heading,1-Math.exp(-dt*3.7));
 if(!s.stuck)leaveGrooves();
 if(s.wedge>.4&&speed>4&&rand()<dt*13)burst(p.x,p.y+.1,p.z,3);
 raceCrossings(x,z);
 if(z<runEnd&&p.z>=runEnd)tone(660,.45,1150);
 // The flags end the timed section. Keep momentum and steering until the skis coast to rest.
 if(p.z>=runEnd&&!s.stuck&&!s.air&&(speed<=.05||p.z>=61)){
  s.done=true;speed=s.slip=0;hints();toast(raceResult());
 }
}
const handPoint=new V(),poleAngle=new T.Euler(),poleFrame=new T.Quaternion();
function skiPose(){
 let s=skiState;
 const on=mode===4,high=on&&p.z< -100;
 skis.visible=on;grooves.visible=on;for(let o of poles)o.visible=on;
 for(let {tile,from,to} of skiChunks)tile.visible=p.z>from-245&&p.z<to+225;
 const blend=smooth((-p.z-80)/62);
 skyline.scale.set(1+blend*.62,1+blend*.3,1+blend*.62);
 skyline.position.set(p.x*blend,(p.y-38)*blend,p.z*blend);
 // Keep the peaks behind the run during the descent into the original valley.
 for(const m of skyline.children){
  const z=m.geometry.boundingSphere?.center.z;
  m.visible=!(on&&z<0&&p.z> -212&&p.z< -84);
 }
 field.visible=!high||p.z> -270;
 if(!on)return;
 // Pivot both skis across the direction of travel without swinging the chase camera.
 const edge=smooth(s.edge),pivot=s.stopSide*edge*1.52+s.lean*s.carve*.25;
 const facing=heading+pivot,a=Math.sin(facing),b=-Math.cos(facing);
 player.rotation.y=-facing;
 player.rotation.x=Math.atan((land(p.x+a,p.z+b)-land(p.x-a,p.z-b))*.5);
 player.rotation.z=Math.atan((land(p.x-b,p.z+a)-land(p.x+b,p.z-a))*.5*Math.cos(player.rotation.x));
 // Reach, plant both tips, drive back and recover over one push.
 const phase=1-s.stroke/.69;
 const reach=smooth(phase/.24),drive=smooth((phase-.29)/.42),recover=smooth((phase-.73)/.27);
 const stroke=reach*(1-recover),crouch=s.tuck*(1-stroke);
 body.position.y=.198-.11*crouch-.07*edge+.045*stroke*(1-drive);
 body.rotation.x=-.17-.5*crouch-.29*stroke*drive-.13*edge;
 body.rotation.y=-pivot*.35;
 body.rotation.z=-s.lean*(.28+.18*s.carve)-s.stopSide*edge*(.08+.32*clamp(speed/12,0,1));
 head.rotation.x=.12+s.tuck*.43;
 for(let j=0;j<2;j++){
  const d=j===0?-1:1;
  blades[j].rotation.y=d*s.wedge*.26;blades[j].position.x=d*(.24+s.wedge*.15);
  const arm=arms[j],pole=poles[j];
  const swing=mix(PI/2,-1.12,drive);
  arm.rotation.x=mix(.1-s.tuck*.5,swing-body.rotation.x,stroke);
  arm.rotation.z=d*mix(.34+Math.min(.5,s.air*.36)+.24*edge,.08,stroke);
  // Orient the shaft in the skier's frame, independent of the arm and torso.
  // As the mitten drops through the stroke, keep the tip above the ski plane.
  handPoint.copy(pole.position).applyQuaternion(arm.quaternion).add(arm.position)
   .applyQuaternion(body.quaternion).add(body.position);
  const clearance=Math.acos(clamp((handPoint.y-.025)/1.30,0,1));
  const back=Math.max(clearance,mix(1.05+.22*s.tuck,1.25*drive,stroke));
  poleFrame.setFromEuler(poleAngle.set(-back,0,d*.085));
  pole.quaternion.copy(body.quaternion).multiply(arm.quaternion).invert().multiply(poleFrame);
 }
 contact.position.y=.055-s.air;
}
