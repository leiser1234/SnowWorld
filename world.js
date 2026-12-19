'use strict';
const T=THREE, $=id=>document.getElementById(id), V=T.Vector3, PI=Math.PI,
 clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t,
 smooth=t=>clamp(t,0,1)**2*(3-2*clamp(t,0,1)), dist=Math.hypot;
let seed=534;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.06,460);
const renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,1950/innerWidth));
 renderer.setSize(innerWidth,innerHeight,false);
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
resize();window.addEventListener('resize',resize);
scene.fog=new T.FogExp2(0xc8e4ef,.0105);
scene.add(new T.HemisphereLight(0xd6ebff,0xc0c9f3,1.94));
const sun=new T.DirectionalLight(0xffecd4,2.04);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-33,right:33,top:33,bottom:-33,near:1,far:130});
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;sun.shadow.bias=-.00018;
scene.add(sun,sun.target);
const fill=new T.DirectionalLight(0xfff1ef,.87);
fill.position.set(3,1,6);scene.add(fill);
const sky=new T.Mesh(new T.SphereGeometry(350,40,32),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir;
 void main(){
 vec3 d=normalize(dir);
 float h=smoothstep(.01,.69,d.y);
 vec3 col=mix(vec3(1.,.846,.687),vec3(.106,.504,.846),pow(h,.45));
 float s=distance(d,normalize(vec3(-.125,.313,-1.)));
 col+=vec3(.6,.34,.115)*exp(-6.*s)+vec3(.66,.55,.35)*(1.-smoothstep(.059,.062,s));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
}));scene.add(sky);
const geo={box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,16,12),low:new T.DodecahedronGeometry(1,0),
 tube:new T.CylinderGeometry(1,1,1,12),cone:new T.ConeGeometry(1,1,12),pine:new T.ConeGeometry(1,1,9,1,false,0,2*PI)};
const mats=new Map();
function mat(c){
 if(c.isMaterial)return c;
 if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));
 return mats.get(c);
}
function at(o,p,x,y,z){p.add(o);o.position.set(x,y,z);return o}
function group(p=scene,x=0,y=0,z=0){return at(new T.Group(),p,x,y,z)}
function shape(p,g,c,x,y,z,a,b,d){
 let o=at(new T.Mesh(typeof g==='string'?geo[g]:g,mat(c)),p,x,y,z);
 o.scale.set(a,b,d);o.castShadow=o.receiveShadow=true;return o;
}
const box=(p,c,...v)=>shape(p,'box',c,...v), ball=(p,c,...v)=>shape(p,'ball',c,...v),
 tube=(p,c,x,y,z,r,h)=>shape(p,'tube',c,x,y,z,r,h,r);
function beam(p,c,a,b,r){
 let start=new V(...a),end=new V(...b),mid=start.clone().lerp(end,.5);
 let o=tube(p,c,...mid.toArray(),r,start.distanceTo(end));
 o.quaternion.setFromUnitVectors(new V(0,1,0),end.sub(start).normalize());return o
}
const snow=0xf1faff,wood=0x945537,dark=0x25394b,red=0xe74632,teal=0x097781,gold=0xffad27;
function discTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;
 let ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'#fff');g.addColorStop(.52,'#ffffff88');g.addColorStop(1,'#ffffff00');
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c);
}
const disc=discTexture(),shadeMat=new T.MeshBasicMaterial({map:disc,transparent:true,opacity:.46,color:0x325977,depthWrite:false});
geo.plane=new T.PlaneGeometry().rotateX(-PI/2);
function shade(p,x,z,w,d,y=.035){
 let m=shape(p,'plane',shadeMat,x,y,z,w,1,d);m.castShadow=m.receiveShadow=false;return m;
}
// A smooth, continuous hill and a shared height field for all snow interactions.
function land(x,z){
 if(z< -84)return alpineHeight(x,z);
 return 21*smooth((-z-6)/59)*smooth((1-x)/13)+
  4*smooth((Math.abs(x)-31)/15)*(1+.45*Math.sin(z*.17))+
  3*smooth((z-56)/20)+3*smooth((-z-48)/24)*smooth((x+1)/14);
}
const step=.2,W=480,H=840,stride=W+1,grid=new T.PlaneGeometry(96,168,W,H).rotateX(-PI/2);
const pos=grid.attributes.position,normal=grid.attributes.normal;
const base=new Float32Array(pos.count),depth=new Float32Array(pos.count),
 pack=new Float32Array(pos.count),colors=new T.BufferAttribute(new Float32Array(pos.count*3),3);
grid.setAttribute('color',colors);
for(let i=0;i<pos.count;i++){
 let x=pos.getX(i),z=pos.getZ(i);
 base[i]=land(x,z)+.022*Math.sin(x*1.3)*Math.cos(z*.83)+.012*Math.cos(x*.6+z*1.9);
 pos.setY(i,base[i]);colors.setXYZ(i,.876,.944,1);
}
grid.computeVertexNormals();
const field=new T.Mesh(grid,new T.MeshLambertMaterial({vertexColors:true}));
field.receiveShadow=true;scene.add(field);
function sample(x,z,data){
 const a=clamp(x/step+W/2,0,W-.001),b=clamp(z/step+H/2,0,H-.001),i=Math.floor(a)+Math.floor(b)*stride;
 return mix(mix(data[i],data[i+1],a%1),mix(data[i+stride],data[i+stride+1],a%1),b%1);
}
function floorAt(x,z){if(z< -84)return alpineHeight(x,z);return sample(x,z,base)+sample(x,z,depth)}
const changed=new Set(),active=new Set();
function stamp(x,z,r,h,press=0,limit=-.68){
 const cx=x/step+W/2,cz=z/step+H/2,n=r/step;
 let amount=0;
 for(let v=Math.floor(cz-n);v<=cz+n;v++)for(let u=Math.floor(cx-n);u<=cx+n;u++){
  if(u<2||u>=W-1||v<2||v>=H-1)continue;
  let f=1-((u-cx)**2+(v-cz)**2)/(n*n);
  if(f<=0)continue;
  const i=u+v*stride,old=depth[i];
  depth[i]=h<0?Math.min(old,Math.max(limit,old+f*h)):Math.min(1.7,old+f*h);
  amount+=Math.abs(depth[i]-old)*step*step;
  pack[i]=press?Math.min(1,pack[i]+press*f):pack[i]*(1-f);
  active.add(i);changed.add(i);
 }
 return amount;
}
let recovery=0;
function snowfall(dt,seconds){
 recovery+=dt;
 if(recovery<.15||!active.size){if(!active.size)recovery=0;return}
 const t=recovery/seconds;recovery=0;
 // Diffuse from a snapshot to prevent a directional bias. Loose piles settle more slowly.
 const next=[];
 for(const i of active){
  let h=depth[i],average=(depth[i+1]+depth[i-1]+depth[i+stride]+depth[i-stride])*.25;
  let value=mix(h,average,Math.min(.46,t*(h<0?13:5)));
  value=Math.sign(value)*Math.max(0,Math.abs(value)-t*(value<0?.68:.20));
  next.push(i,value);
 }
 for(let j=0;j<next.length;j+=2){
  const i=next[j];depth[i]=next[j+1];pack[i]=Math.max(0,pack[i]-t);
  if(!depth[i]&&!pack[i])active.delete(i);
  changed.add(i);
 }
}
function updateGround(){
 if(!changed.size)return;
 let lo=Infinity,hi=0;
 for(let i of changed){
  let h=depth[i],k=Math.min(1,Math.max(0,-h)*3.6+pack[i]*.48);
  pos.setY(i,base[i]+h);colors.setXYZ(i,.876-.53*k,.944-.36*k,1-.19*k);
  lo=Math.min(lo,i);hi=Math.max(hi,i);
 }
 function norm(i){
  const x=pos.getY(i-1)-pos.getY(i+1),z=pos.getY(i-stride)-pos.getY(i+stride),len=dist(x,2*step,z);
  normal.setXYZ(i,x/len,2*step/len,z/len);
 }
 for(let i of changed){norm(i);norm(i-1);norm(i+1);norm(i-stride);norm(i+stride)}
 for(let attr of [pos,colors,normal]){
  attr.clearUpdateRanges();attr.addUpdateRange((lo-stride)*3,(hi-lo+2*stride+1)*3);attr.needsUpdate=true;
 }
 changed.clear();
}
// Winter scenery is batched by material and geometry after construction.
const scenery=group(), solids=[],targets=[],chimneys=[],occluders=[];
const warm=new T.SpriteMaterial({map:disc,color:0xffad42,opacity:.41,depthWrite:false,transparent:true,blending:T.AdditiveBlending});
function glow(x,y,z,w){
 let o=at(new T.Sprite(warm),scene,x,y,z);
 o.scale.set(w,w,1);
}
function obstacle(x,z,r,tree=false){solids.push({x,z,r,tree})}
function tree(x,z,h){
 if(z< -82||z< -65&&Math.abs(x+16)<9)return;
 let p=group(scenery,x,land(x,z)-.16,z);p.rotation.y=rand()*6.28;
 if(Math.abs(x)<39)occluders.push({x,z,h,r:h*.193});
 tube(p,0x654136,0,h*.19,0,h*.044,h*.43);
 const green=[0x18625f,0x135456,0x25716a,0x245763][Math.floor(rand()*4)];
 for(let i=0;i<4;i++){
  const r=h*(.241-.041*i),y=h*(.34+.164*i),size=h*(.37-.036*i);
  shape(p,'pine',green,0,y,0,r,size,r).rotation.y=i;
  shape(p,'pine',i%2?0xe6f5ff:0xf4fbff,0,y+h*.055,0,r*.95,size*.91,r*.95).rotation.y=i+.24;
 }
 if(x>-37&&x<37&&z<72&&z>-74){obstacle(x,z,h*.09,true);shade(p,0,0,h*.65,h*.65,.20)}
}
for(let i=0;i<470;i++){
 let x=rand()*100-50,z=rand()*172-86;
 if(Math.abs(x)>34||z>65||z< -73||(x>3&&z< -20)||(x< -26&&z< -6)||(x>21&&z>1))tree(x,z,3+rand()*9);
}
for(let [x,z,h] of [[-9,5,8],[-12,2,6],[-7,6,4],[-24,1,9],[-26,6,7],[10,6,7],[8,7,4],[18,0,9],[5,-15,7],[2,-17,8],[-2,-19,10],[-4,-23,7],[19,15,8],[-25,20,10],[12,28,7],[15,31,8],[-4,38,6],[2,44,8],[-28,45,6],[4,48,6],[-27,57,9]])tree(x,z,h);
for(let z=-10;z>=-65;z-=5){
 tree(-26-rand()*3,z,4+rand()*5);tree(-5+rand()*2,z,4+rand()*5);
}
const skyline=group();
function peakMesh(x,z,h,r){
 let arr=[],cols=[],rings=[[],[],[],[]],N=13;
 for(let j=0;j<N;j++){
  let a=2*PI*j/N,dx=r*Math.cos(a),dz=r*Math.sin(a),b=.54+rand()*.28;
  for(let k=0;k<4;k++){
   let t=[0,b-.11,b,1][k],q=(1-t)*(k===0?1:.59+rand()*.39);
   rings[k].push([x+dx*q+t*r*.17,-5+t*h,z+dz*q]);
  }
 }
 for(let j=0;j<N;j++)for(let k=0;k<3;k++){
  let a=rings[k],b=rings[k+1],n=(j+1)%N;
  arr.push(...a[j],...b[j],...a[n],...a[n],...b[j],...b[n]);
  for(let m=0;m<2;m++){
   let color=new T.Color(k===2||k===1&&m?0xf9fbff:(j%2?0x779dc1:0x6587ae));
   for(let i=0;i<3;i++)cols.push(...color.toArray());
  }
 }
 let g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
 let m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 skyline.add(m);
}
for(let j=0;j<32;j++){
 let a=2*PI*j/32;peakMesh(Math.sin(a)*104,Math.cos(a)*112,23+rand()*34,24+rand()*25);
}
peakMesh(23,-94,37,24);peakMesh(42,-82,41,28);
const lit=new T.MeshBasicMaterial({color:0xffcd69});
function cabin(x,z,s,angle){
 let p=group(scenery,x,land(x,z),z);p.rotation.y=angle;p.scale.setScalar(s);
 obstacle(x,z,3.95*s);occluders.push({x,z,h:6*s,r:4.04*s});shade(p,0,0,11,10);
 box(p,wood,0,1.52,0,7,3.3,5);
 for(let n=0;n<11;n++)box(p,n%2?0x9d5135:0xb96740,0,n*.29+.13,0,7.18,.266,5.16);
 for(let j=0;j<12;j++)box(p,wood,0,3.23+j*.2,0,7-j*.585,.204,5);
 for(let d of [-1,1]){
  box(p,0x4e3937,d*2,4.2,0,4.98,.28,6.48).rotation.z=-d*.565;
  box(p,snow,d*2,4.52,0,5.18,.46,6.6).rotation.z=-d*.565;
  box(p,dark,d*2,1.85,2.6,1.72,1.6,.15);
  box(p,lit,d*2,1.85,2.69,1.45,1.36,.12);
  box(p,wood,d*2,1.85,2.78,.085,1.4,.08);
  box(p,wood,d*2,1.85,2.78,1.5,.085,.08);
  box(p,snow,d*2,1.05,2.78,1.95,.14,.4);
  box(p,dark,d*2,1.85,-2.6,1.72,1.6,.15);
  box(p,lit,d*2,1.85,-2.69,1.45,1.36,.12);
  box(p,wood,d*2,1.85,-2.78,.085,1.4,.08);
  box(p,wood,d*2,1.85,-2.78,1.5,.085,.08);
  const windowPos=p.localToWorld(new V(d*2,1.85,2.96));
  glow(windowPos.x,windowPos.y,windowPos.z,3.6*s);
  for(let j=0;j<9;j++)ball(p,j%2?lit:red,d*(.18+.45*j),5.12-j*.28,3.3,.091,.115,.091);
 }
 box(p,0x543c36,0,1.18,2.63,1.34,2.48,.24);box(p,teal,0,1.16,2.78,1.08,2.27,.14);
 box(p,lit,0,1.79,2.86,.74,.55,.06);ball(p,gold,.37,1.02,2.9,.08,.08,.08);
 box(p,0x844433,2.22,5.04,-1,.8,2.45,.84);box(p,snow,2.22,6.32,-1,1,.2,1);
 chimneys.push(p.localToWorld(new V(2.22,6.32,-1)));
}
cabin(13,-7,1.22,-.53);cabin(27,-17,.87,-.5);cabin(16,48,1.12,-2.48);
function fence(x,z,n,dx,dz){
 for(let i=0;i<=n;i++){
  let a=x+i*dx,b=z+i*dz,y=land(a,b);
  box(scenery,wood,a,y+.52,b,.22,1.28,.22);ball(scenery,snow,a,y+1.2,b,.2,.12,.2);
  if(i<n)for(let j of [.38,.87]){
   let yy=land(a+dx,b+dz);
   beam(scenery,0xb16a43,[a,y+j,b],[a+dx,yy+j,b+dz],.084);
   if(j>.5)beam(scenery,snow,[a,y+j+.065,b],[a+dx,yy+j+.065,b+dz],.08);
   obstacle(a+dx*.5,b+dz*.5,dist(dx,dz)*.5);
  }
 }
}
fence(-7,4,5,.15,-2.7);fence(7,4,5,2,-.2);fence(-30,9,3,2.6,-.8);fence(7,38,6,2.5,1);
function lamp(x,z){
 let p=group(scenery,x,land(x,z),z);obstacle(x,z,.22);
 tube(p,wood,0,1.35,0,.1,2.9);glow(x,land(x,z)+3.08,z+.26,1.8);
 box(p,dark,0,2.78,0,.52,.14,.52);box(p,lit,0,3.1,0,.39,.57,.39);
 for(let d of [-1,1])for(let t of [-1,1])box(p,dark,.2*d,3.1,.2*t,.04,.6,.04);
 box(p,dark,0,3.4,0,.57,.13,.57);ball(p,snow,0,3.5,0,.38,.16,.38);
}
lamp(-6.9,4);lamp(7,4);lamp(-23,5);lamp(4,38);
for(let [x,z,r] of [[0,-2,1.08],[5,-7,.9],[-4,-12,.84]]){
 let p=group(scenery,x,land(x,z)+1.72,z);targets.push({x,y:p.position.y,z,r});obstacle(x,z,.46);
 box(p,wood,0,-.99,0,.23,1.9,.23);shade(p,0,0,2.4,1,-1.68);
 for(let i=0;i<6;i++)tube(p,[wood,red,snow,red,snow,red][i],0,0,i?.12+i*.012:0,r*[1,.946,.752,.562,.374,.188][i],i?.024:.24).rotation.x=PI/2;
 ball(p,snow,0,r*.971,0,r*.55,.118,.2);
}
for(let z=-66;z<0;z+=8)for(let s of [-1,1]){
 let x=-16+s*5.8,y=land(x,z);
 tube(scenery,wood,x,y+1.02,z,.055,2.15);
 shape(scenery,'cone',s===1?teal:red,x+.44,y+1.86,z,.3,1,.06).rotation.z=-PI/2;
}
// A line of pennants above the run-out marks the transition to level ground.
for(let x of [-21.8,-10.2]){
 tube(scenery,wood,x,2.46,-6,.117,5);
 ball(scenery,snow,x,4.97,-6,.165,.13,.165);
 obstacle(x,-6,.14);
}
function buntingY(t){return 4.92-3.9*t*(1-t)}
for(let i=0;i<20;i++){
 let x=-21.8+i*.58;
 beam(scenery,dark,[x,buntingY(i/20),-6],[x+.58,buntingY((i+1)/20),-6],.025);
 shape(scenery,'cone',[red,gold,teal,snow][i%4],x+.29,buntingY((i+.5)/20)-.35,-6,.26,.7,.055).rotation.x=PI;
}
function batch(){
 scenery.updateMatrixWorld(true);
 const bins=new Map();
 scenery.traverse(o=>{
  if(!o.isMesh)return;
  let key=o.geometry.id+'-'+o.material.id;
  if(!bins.has(key))bins.set(key,[]);
  bins.get(key).push(o);
 });
 for(const objects of bins.values()){
  let o=objects[0],m=new T.InstancedMesh(o.geometry,o.material,objects.length);
  objects.forEach((v,i)=>m.setMatrixAt(i,v.matrixWorld));
  m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow;scene.add(m);
 }
 scene.remove(scenery);scenery.clear();
}
batch();
const player=group(),body=group(player),head=group(body,0,1.53,0),feet=[],arms=[];
const coat=0xe8432b,navy=0x183958,skin=0xffba89;
const contact=shade(player,0,0,1.55,1.12,.055);
for(let s of [-1,1]){
 const leg=group(body,s*.158,.56,0);feet.push(leg);
 ball(leg,navy,0,-.21,0,.145,.322,.153);
 ball(leg,0x553b38,0,-.447,-.049,.163,.139,.233);
 tube(leg,0x8c5137,0,-.349,0,.156,.16);
 tube(leg,0xe8c295,0,-.28,0,.16,.065);
 const arm=group(body,s*.34,1.16,0);arms.push(arm);
 ball(arm,coat,s*.075,-.214,0,.139,.31,.16);
 tube(arm,navy,s*.088,-.408,0,.132,.107);
 ball(arm,gold,s*.091,-.55,-.02,.137,.159,.143);
 ball(arm,gold,s*.025,-.51,-.112,.07,.09,.063);
}
ball(body,coat,0,.93,0,.435,.505,.332);
for(let i=0;i<3;i++)ball(body,coat,0,.711+i*.207,0,.431-i*.012,.22,.336);
ball(body,0xb22f24,0,.624,0,.396,.105,.3);
ball(body,teal,0,1.315,0,.459,.146,.41);
box(body,teal,-.29,1.1,.307,.18,.45,.086).rotation.z=-.28;
box(body,0xffcf64,-.33,.94,.308,.19,.045,.098).rotation.z=-.28;
ball(head,0x643625,0,.06,.03,.396,.395,.369);
ball(head,skin,0,.035,-.083,.363,.341,.332);
for(let s of [-1,1]){
 ball(head,navy,s*.144,.056,-.392,.032,.052,.032);
 ball(head,0xf48665,s*.225,-.018,-.336,.066,.039,.026);
 ball(head,0x673425,s*.317,.104,-.166,.06,.139,.096);
}
const mouth=ball(head,0x622030,0,-.077,-.394,.073,.015,.021);
const tongue=ball(head,0xff6685,0,-.131,-.443,.068,.029,.088);
ball(head,gold,0,.3,0,.414,.337,.412);
tube(head,0xff9723,0,.246,0,.435,.173);
for(let i=0;i<40;i++)ball(head,0xffae26,.426*Math.sin(i*PI/20),.245,.426*Math.cos(i*PI/20),.018,.088,.022);
ball(head,snow,0,.666,0,.151,.149,.151);
for(let i=0;i<8;i++)ball(head,snow,.108*Math.cos(i*PI/4),.69,.106*Math.sin(i*PI/4),.062,.074,.062);
const held=ball(arms[1],snow,.08,-.664,-.076,.14,.14,.14);
const shovel=group(arms[1],.12,-.55,0);
shovel.rotation.x=1.39;
shovel.rotation.y=-.15;
tube(shovel,wood,0,0,0,.039,1.51);
box(shovel,teal,0,.75,0,.27,.072,.085);
box(shovel,teal,0,-.79,0,.52,.57,.056);
for(let d of [-1,1])box(shovel,teal,d*.251,-.79,-.056,.032,.57,.15);
box(shovel,0x99bfd3,0,-1.067,0,.54,.067,.068);
const loadOfSnow=ball(shovel,snow,0,-.80,-.096,.247,.28,.142);
const sled=group(player);
for(let d of [-1,1]){
 box(sled,red,d*.387,.092,.07,.083,.113,1.77);
 beam(sled,red,[d*.387,.092,-.79],[d*.387,.27,-1.05],.055);
 for(let f of [-1,1])box(sled,wood,d*.387,.2,.56*f,.073,.257,.087);
}
for(let j=-2;j<=2;j++)box(sled,0xe69541,j*.183,.36,.03,.165,.082,1.72);
box(sled,red,0,.28,-1.05,.93,.085,.094);
const snowFolk=new Set();
function snowman(x,z){
 let obj=group(scene,x,floorAt(x,z),z);
 let parts=[group(obj),group(obj),group(obj)];
 shade(parts[0],0,0,2.8,2.8);
 ball(parts[0],snow,0,.53,0,.78,.73,.78);
 ball(parts[1],snow,0,1.39,0,.605,.617,.60);
 ball(parts[2],snow,0,2.14,0,.472,.47,.472);
 const decor=Array.from({length:6},()=>group(obj));
 const [sticks,hat,scarf,nose,coal,buttons]=decor;
 tube(scarf,red,0,1.82,0,.51,.18);box(scarf,red,.31,1.59,.46,.191,.55,.072);
 for(let j=0;j<4;j++)box(scarf,red,.244+j*.043,1.282,.46,.028,.089,.068);
 tube(hat,navy,0,2.486,0,.542,.082);tube(hat,navy,0,2.701,0,.36,.426);
 tube(hat,red,0,2.604,0,.365,.104);
 for(let d of [-1,1]){
  ball(coal,dark,d*.176,2.216,.434,.068,.068,.057);
  beam(sticks,wood,[d*.39,1.34,0],[d*1.14,1.85,0],.054);
  beam(sticks,wood,[d*.88,1.66,0],[d*.93,1.95,0],.036);
  beam(sticks,wood,[d*.98,1.73,0],[d*1.22,1.69,0],.027);
 }
 for(let j=-2;j<=2;j++)ball(coal,dark,j*.083,1.983+j*j*.018,.438,.027,.026,.026);
 shape(nose,'cone',0xff7012,0,2.139,.625,.093,.43,.093).rotation.x=PI/2;
 for(let j=-1;j<=1;j++)ball(buttons,dark,0,1.35+j*.238,.594-j*j*.054,.049,.05,.05);
 const man={x,z,obj,parts,decor,level:3,sway:0};
 man.solid={x,z,r:.72,man};solids.push(man.solid);snowFolk.add(man);
 return man;
}
const mascot=snowman(4.35,4.8);mascot.obj.rotation.y=-.43;
const trailFriend=snowman(-18.85,6);
trailFriend.obj.rotation.y=PI-.18;
// Snow particles, powder puffs and wisps of chimney smoke.
const count=3600,points=new T.BufferGeometry(),coords=new T.BufferAttribute(new Float32Array(count*3),3);
for(let i=0;i<count;i++)coords.setXYZ(i,rand()*42-21,rand()*24-8,rand()*42-21);
points.setAttribute('position',coords);
const flakes=new T.Points(points,new T.PointsMaterial({size:.126,map:disc,transparent:true,depthWrite:false,opacity:.96}));
flakes.frustumCulled=false;scene.add(flakes);
const smoke=[];
for(let origin of chimneys)for(let i=0;i<7;i++){
 const o=shape(scene,'low',new T.MeshBasicMaterial({color:0xfff9ec,transparent:true,depthWrite:false}),0,0,0,1,1,1);
 o.castShadow=false;smoke.push({o,origin,i});
}
const puffs=[];
function burst(x,y,z,n=7){
 for(let i=0;i<n&&puffs.length<100;i++){
  let r=.024+rand()*.065;
  let o=shape(scene,'low',snow,x,y,z,r,r,r);
  puffs.push({o,v:new V(rand()*3-1.5,rand()*2.5+.4,rand()*3-1.5),t:.27+rand()*.24});
 }
}
function ambience(dt,time,fast){
 const p=player.position;
 for(let i=0;i<count;i++){
  let x=coords.getX(i)+dt*(.44+.48*Math.sin(time+i)),y=coords.getY(i)-dt*(1+(i%8)*.112)*(fast?2.4:1),z=coords.getZ(i)+.22*dt;
  x-=42*Math.round((x-p.x)/42);z-=42*Math.round((z-p.z)/42);
  y-=24*Math.round((y-p.y-4)/24);
  coords.setXYZ(i,x,y,z);
 }
 coords.needsUpdate=true;points.setDrawRange(0,fast?count:1620);
 for(let {o,origin,i} of smoke){
  let t=(time/6+i/7)%1;o.position.copy(origin);o.position.y+=4*t;o.position.x+=t*t*3;
  o.material.opacity=.42*(1-t);o.scale.setScalar(.21+.73*t);
 }
 for(let j=puffs.length-1;j>=0;j--){
  let a=puffs[j];a.v.y-=7*dt;a.o.position.addScaledVector(a.v,dt);a.t-=dt;
  if(a.t<0){scene.remove(a.o);puffs.splice(j,1)}
 }
 sky.position.copy(camera.position);
 sun.target.position.copy(p);sun.position.copy(p).add(new V(-34,48,-24));
}
