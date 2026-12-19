'use strict';
// Resting snow is batched in pages. A new throw never evicts an older one.
const deposits=[],fragments=[],settledPieces=[];
function deposit(x,y,z,r,stuck=false){
 let page=deposits.at(-1);
 if(!page||page.mesh.count===256){
  let mesh=new T.InstancedMesh(geo.ball,mat(0xe2f4ff),256);
  mesh.count=0;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
  scene.add(mesh);page={mesh,rests:[]};deposits.push(page);
 }
 const m=new T.Matrix4().makeScale(r,stuck?r:.89*r,stuck?.52*r:r);
 m.setPosition(x,stuck?y:floorAt(x,z)+.66*r,z);
 let i=page.mesh.count++;
 page.mesh.setMatrixAt(i,m);page.mesh.instanceMatrix.needsUpdate=true;
 if(!stuck)page.rests.push({i,x,z,r});
}
const levels=[.53,1.39,2.14];
function snowContact(q,r){
 for(const m of snowFolk){
  if(Math.abs(m.x-q.x)>1+r||Math.abs(m.z-q.z)>1+r)continue;
  for(let i=m.level-1;i>=0;i--){
   const center=new V(m.x,m.obj.position.y+levels[i],m.z);
   if(center.distanceToSquared(q)<(ballSizes[i]+r)**2)return {man:m,part:i,center};
  }
 }
}
// Fragments spin around their own centers, with a short bounce and a persistent resting pose.
function toss(o,r,dx,dz,energy,lift=1){
 const a=rand()*PI*2,spread=energy*(.26+.58*rand());
 const forward=energy*(.15+.7*rand());
 const v=new V(Math.cos(a)*spread+dx*forward,(.25+energy*(.25+.38*rand()))*lift,Math.sin(a)*spread+dz*forward);
 fragments.push({o,r,v,spin:new V(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(3+energy),bounces:0});
}
function chips(q,r,count,dx,dz,energy){
 for(let j=0;j<count;j++){
  const radius=r*(.38+.62*rand());
  const o=shape(scene,'low',j%3?snow:0xd4ebfc,q.x+(rand()-.5)*r*2,q.y+(rand()-.5)*r*2,q.z+(rand()-.5)*r*2,radius,radius*.88,radius);
  toss(o,radius,dx,dz,energy);
 }
}
function scatterDecor(m,index,dx,dz,energy){
 const part=m.decor[index];
 if(!part.visible||!part.children.length)return;
 // Keep the hat, scarf and individual branches intact. Eyes and buttons scatter separately.
 const items=part.children.slice();
 const batches=index===0?[items.slice(0,3),items.slice(3)]:index>3?items.map(o=>[o]):[items];
 for(let pieces of batches){
  const box3=new T.Box3();
  for(let o of pieces)box3.expandByObject(o);
  const center=box3.getCenter(new V()),holder=group(scene,...center.toArray());
  for(let item of pieces)holder.attach(item);
  const radius=[.13,.24,.16,.074,.043,.047][index];
  toss(holder,radius,dx,dz,energy,1.15);
 }
 part.visible=false;
}
function breakMan(m,dx,dz,energy,gentle=false){
 m.obj.updateWorldMatrix(true,true);
 for(let i=0;i<m.level;i++){
  const r=ballSizes[i],q=new V(m.x,m.obj.position.y+levels[i],m.z);
  const n=gentle?4:Math.min(18,6+Math.floor(energy*.9));
  chips(q,r*.45,n,dx,dz,energy);
  burst(q.x,q.y,q.z,gentle?6:16);
  const ballMesh=m.parts[i].children[i===0?1:0];
  if(ballMesh.geometry!==geo.ball)ballMesh.geometry.dispose();
 }
 for(let i=0;i<m.decor.length;i++)scatterDecor(m,i,dx,dz,energy);
 scene.remove(m.obj);snowFolk.delete(m);
 const k=solids.indexOf(m.solid);if(k>=0)solids.splice(k,1);
 const index=people.indexOf(m);if(index>=0)people.splice(index,1);
 if(craft.man===m){
  Object.assign(craft,{man:null,rolling:false,carrying:false,step:0,transfer:null,decorating:false,fill:0,saved:null});
  refreshWorkshop();hints();
 }
 stamp(m.x,m.z,.97,.12);tone(155,.36,44);
}
function hitMan(hit,q,r,v){
 const {man:m,part:i,center}=hit,mesh=m.parts[i].children[i===0?1:0];
 const force=clamp((r/.114)**1.8*v.length()/16,.38,5);
 const dir=v.clone().normalize(),out=q.clone().sub(center).normalize();
 const local=out.clone().applyQuaternion(m.obj.quaternion.clone().invert());
 // Only change the struck ball's surface. Each snowman owns its damaged geometry.
 if(mesh.geometry===geo.ball)mesh.geometry=new T.SphereGeometry(1,38,26);
 const g=mesh.geometry,attr=g.attributes.position;
 const width=.26+r*.7,unit=new V();
 for(let j=0;j<attr.count;j++){
  unit.fromBufferAttribute(attr,j);
  let amount=Math.max(0,1-unit.distanceToSquared(local)/(width*width));
  if(amount>0){
   unit.multiplyScalar(1-amount*amount*(.022+.008*force));
   unit.setLength(Math.max(.90,unit.length()));
   attr.setXYZ(j,unit.x,unit.y,unit.z);
  }
 }
 attr.needsUpdate=true;g.computeVertexNormals();
 // Compact the snow in place. Only a rider collision can dislodge pieces.
 m.sway=.32;
 const tilt=.012+force*.005;
 m.obj.rotation.z=-dir.x*tilt;m.obj.rotation.x=dir.z*tilt;
}
function riderImpact(x,z,dx,dz,velocity,sledding){
 for(const m of snowFolk){
  const distance=dist(x-m.x,z-m.z);
  if(distance>m.solid.r+(sledding?.52:.34)||(!sledding&&skiState.air>levels[Math.max(0,m.level-1)]+ballSizes[Math.max(0,m.level-1)]))continue;
  const energy=Math.min(15,velocity*(sledding?.115:.46));
  breakMan(m,dx,dz,energy,sledding);
 }
}
function updateImpacts(dt){
 for(let m of snowFolk){
  m.obj.position.y=floorAt(m.x,m.z);
  if(m.sway>0){
   m.sway=Math.max(0,m.sway-dt);
   m.obj.rotation.x*=Math.exp(-dt*10);m.obj.rotation.z*=Math.exp(-dt*10);
   if(!m.sway)m.obj.rotation.x=m.obj.rotation.z=0;
  }
 }
 for(let j=fragments.length-1;j>=0;j--){
  const f=fragments[j],q=f.o.position;
  f.v.y-=9.81*dt;q.addScaledVector(f.v,dt);
  f.o.rotation.x+=f.spin.x*dt;f.o.rotation.y+=f.spin.y*dt;f.o.rotation.z+=f.spin.z*dt;
  const y=floorAt(q.x,q.z)+f.r*.79;
  if(q.y<=y&&f.v.y<=0){
   q.y=y;
   if(++f.bounces>=3||Math.abs(f.v.y)<1){
    // Keep snow and fallen accessories on the surface as the snow recovers.
    settledPieces.push({o:f.o,h:f.r*.79});fragments.splice(j,1);continue;
   }
   f.v.y*=-.28;f.v.x*=.59;f.v.z*=.59;f.spin.multiplyScalar(.6);
  }
 }
}
function settleDeposits(){
 if(!changed.size)return;
 for(let {o,h} of settledPieces)o.position.y=floorAt(o.position.x,o.position.z)+h;
 for(let {mesh,rests} of deposits)for(let {i,x,z,r} of rests){
  const a=mesh.instanceMatrix,j=i*16+13,h=floorAt(x,z)+.66*r;
  if(Math.abs(a.array[j]-h)>.0005){a.array[j]=h;a.needsUpdate=true}
 }
}
