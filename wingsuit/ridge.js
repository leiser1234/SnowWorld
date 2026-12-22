'use strict';
// Build the open jump once. Its tiles and obstacles are kept separate from the
// original course. Sample most densely along the crest and around the launch.
const alpine=group(scene),groves=[];
let builtRidge=false;
function setMountain(value){
 selectArea(value);
 if(ridge&&!builtRidge){
  builtRidge=true;
  const saveSeed=seed;
  seed=8981;
  obstacleArea='ridge';
  buildRidge();
  obstacleArea='shared';
  seed=saveSeed;
 }
 alpine.visible=ridge;
 camera.far=ridge?18000:1650;
 camera.near=ridge?.18:.1;
 scene.fog.density=ridge?.000243:.00122;
 scene.fog.color.setHex(ridge?0xc7deed:0xc0def7);
 sky.scale.setScalar(ridge?11.5:1);
 peaks.scale.set(ridge?9:1,ridge?5.7:1.22,ridge?9:1);
 for(const [i,g] of hoops.entries()){
  const [z,x,w]=markers[i],old=canyonMarkers[i];
  const s=w/old[2];
  g.scale.setScalar(s);
  g.position.set(x-old[1]*s,lineY(z)*(1-s),z*(1-s));
 }
}
function ridgeView(r){
 for(const {tile,x,z} of groves)tile.visible=hypot(x-r.x,z-r.z)<3000;
}
function buildRidge(){
 const xs=[0];
 for(let a=0;a<7300;){
  a+=a<30?3:a<168?6:a<490?15:a<1650?38:72;
  xs.push(a);xs.unshift(-a);
 }
 const zs=[-6500];
 for(let z=-6500;z<13700;){
  z+=z< -400?60:z< -50?10:z<90?2:z<1850?7:z<3400?12:z<6850?15:78;
  if(z> -12&&z<0)z=-10+2*Math.round((z+10)/2);
  zs.push(z);
 }
 const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const darkStone=new T.Color(0x344259),granite=new T.Color(0x948b85),slate=new T.Color(0x52647a);
 const snow=new T.Color(0xf7fbff),shade=new T.Color(0x8ab4d7),water=new T.Color(0x6ac5d3);
 const color=new T.Color();
 // Indexed vertices keep the broad snowfields smooth. Derive colours from
 // continuous slope and elevation so there are no seams at tile boundaries.
 for(let start=0;start<zs.length-1;start+=44){
  const n=min(44,zs.length-1-start),width=xs.length;
  const positions=new Float32Array((n+1)*width*3),colors=new Float32Array(positions.length);
  const indices=new Uint16Array(n*(width-1)*6);
  let k=0;
  for(let j=0;j<=n;j++)for(let i=0;i<width;i++){
   const x=xs[i],z=zs[start+j],y=ridgeHeight(x,z),v=j*width+i;
   const rock=nearRock(x,z),step=24-20*rock;
   const vx=(y-ridgeHeight(x+step,z))/step,vz=(y-ridgeHeight(x,z+step))/step;
   const slope=hypot(vx,vz),light=clamp(.28+.8*(.75+.68*vx-.29*vz)/hypot(1,slope));
   const layer=.5+.5*sin(y*.047+x*.028+z*.008);
   const deposit=smooth((1.57-.38*rock-slope+.26*layer+.16*sin(x*.026+z*.034))*1.55);
   color.copy(darkStone).lerp(slate,light).lerp(granite,layer*light*.71)
    .lerp(shade,deposit).lerp(snow,deposit*light).multiplyScalar(.6+.41*light);
   if(y< -98)color.lerp(water,smooth((-y-98)/14));
   positions[3*v]=x;positions[3*v+1]=y;positions[3*v+2]=z;
   color.toArray(colors,3*v);
   if(i&&j){
    indices[k++]=v-width-1;indices[k++]=v-1;indices[k++]=v-width;
    indices[k++]=v;indices[k++]=v-width;indices[k++]=v-1;
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(positions,3));
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  g.setIndex(new T.BufferAttribute(indices,1));
  at(new T.Mesh(g,material),alpine);
 }
 // The ice-filled hollows are far below the summit and ridge.
 const ice=at(new T.Mesh(new T.PlaneGeometry(14400,19500),new T.MeshBasicMaterial({color:0x76c7df,side:T.DoubleSide})),alpine,0,-115,3400);
 ice.rotation.x=-PI/2;
 // Jagged fins and wind-packed snow on the flanks of the arête.
 const fins=batch(alpine);
 for(let j=0;j<440;j++){
  const z=6+random()**1.6*2240,s=random()<.5?-1:1;
  const width=4+random()*19,x=crest(z)+s*(19+width+random()*152);
  const h=(13+random()*63)*min(1,.32+z/150);
  const y=ridgeHeight(x,z);
  fins.add('rock',j%3?0x485769:0x6c7177,x,y,z,width,h,width*1.55,.19,.32,s*.18);
  if(random()<.82)fins.add('rock',0xd9edfc,x-s*.14*h,y+h*.74,z+.09*h,width*.75,h*.27,width*1.14,.16,.32,s*.21);
  obstacle(x,z,width*.82,width*1.2,y+h*.94,'Rock fin');
 }
 fins.finish();
 // Lower forest islands, open meadows and broad swathes of bare snow.
 for(let j=0;j<54;j++){
  const cx=(random()>.5?1:-1)*(195+random()*1970),cz=3100+random()*4620;
  const tile=group(alpine),b=batch(tile);
  groves.push({tile,x:cx,z:cz});
  for(let i=0;i<124;i++){
   const x=cx+(random()+random()-1)*370,z=cz+(random()+random()-1)*295;
   if(abs(x)<44||(z>5950&&abs(x)<275))continue;
   const h=14+random()*22,y=ridgeHeight(x,z);
   if(y< -86||abs(y-ridgeHeight(x+8,z))>8)continue;
   b.add('pine',0x164658,x,y+h*.35,z,h*.23,h*1.3,h*.23);
   b.add('pine',0xcee7fa,x,y+h*.65,z,h*.166,h*.85,h*.166);
   obstacle(x,z,h*.2,h*.2,y+h,'Tree');
  }
  b.finish();
 }
}
function nearRock(x,z){return 1-smooth((abs(z)+abs(x)*2-400)/2400)}
