'use strict';
const T=THREE,V=T.Vector3,$=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({canvas:$('snow'),antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.1,1650);
const skyLight=new T.HemisphereLight(0xb8e0ff,0x8ba4cc,1.67),sun=new T.DirectionalLight(0xfff1dd,2.03);
scene.add(skyLight,sun,sun.target);
scene.fog=new T.FogExp2(0xc0def7,.00122);
let seed=1;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function at(o,p,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const group=(...a)=>at(new T.Group(),...a);
const allMats=new Map(),shapes={box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,16,12),tube:new T.CylinderGeometry(1,1,1,10),pine:new T.ConeGeometry(1,1,9),rock:new T.DodecahedronGeometry(1)};
function mat(c){
 if(c.isMaterial)return c;
 if(!allMats.has(c))allMats.set(c,new T.MeshLambertMaterial({color:c}));
 return allMats.get(c);
}
function shape(p,type,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 const o=at(new T.Mesh(shapes[type],mat(c)),p,x,y,z);
 o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;return o;
}
const box=(p,c,...args)=>shape(p,'box',c,...args),ball=(p,c,...args)=>shape(p,'ball',c,...args);
const tube=(p,c,x,y,z,r,h)=>shape(p,'tube',c,x,y,z,r,h,r);
const navy=0x0b2443,red=0xff4432,white=0xf5fbff,teal=0x02c8c4,yellow=0xffbd24;
const sky=at(new T.Mesh(new T.SphereGeometry(1420,56,48),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{night:{value:0}},
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 ray;uniform float night;
 float hash(vec2 p){return fract(sin(dot(p,vec2(77.41,113.63)))*4813.31);}
 void main(){
 vec3 d=normalize(ray);
 float h=pow(smoothstep(-.24,.28,d.y),.64);
 vec3 day=mix(vec3(1.,.849,.663),vec3(.023,.285,.85),h);
 vec3 dusk=mix(vec3(.045,.108,.27),vec3(.001,.005,.036),h);
 float s=distance(d,normalize(vec3(-.476,.167,1.)));
 float star=hash(floor(d.xy*300.));
 dusk+=smoothstep(.997,1.,star)*.65*(1.-smoothstep(.05,.3,length(fract(d.xy*300.)-.5)));
 vec3 col=mix(day,dusk,night)+mix(vec3(.86,.51,.21),vec3(.08,.12,.28),night)*exp(-6.*s);
 col+=vec3(1.,.93,.82)*(1.-smoothstep(.041,.043,s));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
})),scene);
const peaks=group(scene);
const ridgeMaterials=[];
function skyline(){
 seed=451;
 for(let row=0;row<3;row++){
  const xyz=[],rgb=[],n=168,radius=1060-row*136,profiles=[];
  for(let j=0;j<n;j++){
   const a=j*tau/n;
   const peak=.225+sin(a*8+row*4)*.061+cos(a*15-row)*.048+.052*random()+.025*sin(a*27);
   profiles.push(peak-row*.135);
  }
  function vert(i,k){
   const a=(i+sin(i*3.5+k)*.28+k*.47)*tau/n,r=radius-k*19;
   return [r*sin(a),radius*(profiles[i%n]*(1-k*.075)-k*.073+.026*sin(i*3+k)*Math.min(1,k)),r*cos(a)];
  }
  function tri(a,b,c,l){
   const light=sin(a[0]*.128+a[2]*.322)>.08;
   let color=new T.Color(l<1.6&&random()>.09?light?0xf8fbff:0xafcce4:light?0x90acc9:0x6789aa);
   color.lerp(new T.Color(0xc0def7),min(1,.40-row*.09+max(0,l-1)*.091));
   for(const v of [a,b,c]){xyz.push(...v);rgb.push(...color.toArray())}
  }
  for(let i=0;i<n;i++)for(let k=0;k<16;k++){
   const a=vert(i,k),b=vert(i+1,k),c=vert(i,k+1),d=vert(i+1,k+1);
   tri(a,b,c,k);tri(b,d,c,k+.45);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});ridgeMaterials.push(m);
  at(new T.Mesh(g,m),peaks);
 }
}
skyline();peaks.scale.y=1.22;
const resort=group(scene),tiles=[],owned=[],lights=new T.MeshBasicMaterial({color:0xfff2be});
function batch(parent){
 const pieces=new Map(),helper=new T.Object3D();
 return {
  add(kind,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   // Keep lit windows separate, but draw all timber, snow and stone
   // instances of a given shape together, even on the village tiles.
   const key=kind+(c.uuid||'solid');
   if(!pieces.has(key))pieces.set(key,{kind,c:c.isMaterial?c:0xffffff,parts:[]});
   helper.position.set(x,y,z);helper.rotation.set(rx,ry,rz,'YXZ');helper.scale.set(w,h,d);helper.updateMatrix();
   pieces.get(key).parts.push({matrix:helper.matrix.clone(),color:c.isMaterial?null:mat(c).color});
  },
  finish(){
   for(const {kind,c,parts} of pieces.values()){
    const o=at(new T.InstancedMesh(shapes[kind],mat(c),parts.length),parent);
    parts.forEach(({matrix,color},i)=>{o.setMatrixAt(i,matrix);if(color)o.setColorAt(i,color)});
    o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();owned.push(o);
   }
  }
 };
}
function pine(b,x,z,h){
 const y=hill.height(x,z);obstacle(x,z,.21*h,.21*h,y+h,'Tree');
 b.add('tube',0x273c52,x,y+h*.16,z,h*.032,h*.66,h*.032);
 for(let k=0;k<3;k++){
  const w=(.235-k*.055)*h,H=(.47-k*.03)*h,Y=y+(.33+k*.222)*h;
  b.add('pine',0x0d4855,x,Y,z,w,H,w);
  b.add('pine',0xecf8ff,x,Y+h*.069,z,w*.88,H*.79,w*.88);
 }
}
const lifts=[];
function crossing(z,village=false,ascent=null){
 const x=hill.center(z),y=hill.height(x,z);
 const tile=group(resort,x,y,z),cars=[];
 tiles.push({tile,begin:z-14,end:z+14});
 const low=ascent?98:163,high=ascent?219:163,sign=ascent?.side||1,span=low+high;
 const base=hill.height(x-sign*low,z)-y+14;
 const cable=u=>{
  if(!ascent)return (village?hill.lift.height:41)+15*(u/163)**2;
  const run=low+sign*u;
  return base+run*Math.tan(PI/6)-3.2*sin(PI*run/span);
 };
 for(const side of [-1,1]){
  const dz=side*4;
  const pts=Array.from({length:65},(_,i)=>{const u=sign*(i*span/64-low);return new V(u,cable(u),dz)});
  const rope=new T.TubeGeometry(new T.CatmullRomCurve3(pts),64,.092,5,false);
  at(new T.Mesh(rope,mat(navy)),tile);
  const foot=sign*(side<0?-low:high),top=cable(foot);
  const height=ascent?top+y-hill.height(x+foot,z)+3:78;
  tube(tile,navy,foot,top-height/2,0,.88,height);
  box(tile,navy,foot,top-1,0,2,1.7,11);
  if(ascent&&side>0){
   // A rock spur brings the upper station down to the mountainside.
   const rockHeight=height-11;
   shape(tile,'rock',0x577da0,foot+sign*23,top-10-rockHeight,0,46,rockHeight,59);
   shape(tile,'rock',white,foot+sign*21,top-36,0,37,29,47);
   box(tile,navy,foot,top-4,0,12,6,15);
   box(tile,white,foot,top-.83,0,13,.87,16);
  }
  if(ascent&&side<0){
   box(tile,navy,foot,top-2,0,9,2.5,14);
   box(tile,red,foot,top-.72,0,9.4,.82,14.4);
   box(tile,white,foot,top-.16,0,9.6,.4,14.6);
  }
  const count=ascent?.chair?9:ascent?5:3;
  const car=new T.Group();
  for(let k=0;k<count;k++)cars.push({car,dz,side,offset:(side===1?75:13)+k*(span-2)/count});
  tube(car,navy,0,-1.45,0,.107,3.2);
  if(ascent?.chair){
   // Exposed four-seat chairs with tubular hangers and a lowered rail.
   box(car,navy,0,-2.32,0,.19,.19,4.68);
   for(const edge of [-1,1]){
    tube(car,navy,0,-3.49,edge*2.24,.095,2.41);
    box(car,navy,side*.51,-3.98,edge*2.24,1.22,.10,.10);
   }
   box(car,navy,side*1.1,-3.98,0,.14,.14,4.58);
   box(car,navy,0,-4.69,0,1.64,.2,4.6);
   for(let n=0;n<4;n++){
    box(car,red,0,-4.5,n*1.12-1.68,1.46,.22,1.06);
    box(car,teal,-side*.68,-3.92,n*1.12-1.68,.21,1.3,1.06);
   }
   continue;
  }
  box(car,navy,0,-4.06,0,4.35,3.52,3.57);
  box(car,red,0,-5.32,0,4.39,1.14,3.63);
  box(car,red,0,-2.24,0,4.47,.38,3.7);
  box(car,white,0,-2,0,4.52,.16,3.74);
  for(let s of [-1,1]){
   box(car,0x3d91b6,s*1.02,-3.64,-1.79,1.79,1.87,.044);
   box(car,0x3d91b6,s*2.18,-3.64,0,.046,1.87,2.86);
  }
 }
 // Each moving lift needs only two draws, for seats and hangers.
 const meshes=[];
 for(const geometry of [shapes.box,shapes.tube]){
  const parts=[];
  for(const cabin of cars)for(const piece of cabin.car.children){
   if(piece.geometry!==geometry)continue;
   piece.updateMatrix();
   parts.push({cabin,piece});
  }
  const mesh=at(new T.InstancedMesh(geometry,mat(0xffffff),parts.length),tile);
  parts.forEach(({piece},i)=>{mesh.setMatrixAt(i,piece.matrix);mesh.setColorAt(i,piece.material.color)});
  mesh.frustumCulled=false;mesh.castShadow=true;
  meshes.push({mesh,parts});
 }
 lifts.push({tile,cable,cars,meshes,span,left:sign>0?low:high});
}
for(const lift of hill.valleyLifts)crossing(lift.z,false,lift);
function cableCars(t){
 for(const {tile,cable,cars,meshes,span,left} of lifts)if(tile.visible){
  for(const cabin of cars){
   const {side,offset}=cabin;
   const phase=(t*4+offset)%(span-2);
   const u=1-left+(side>0?phase:span-2-phase);
   cabin.x=u;cabin.y=cable(u);
  }
  for(const {mesh,parts} of meshes){
   const data=mesh.instanceMatrix.array;
   parts.forEach(({cabin,piece},i)=>{
    const p=piece.position;
    data[16*i+12]=p.x+cabin.x;
    data[16*i+13]=p.y+cabin.y;
    data[16*i+14]=p.z+cabin.dz;
   });
   mesh.instanceMatrix.needsUpdate=true;
  }
 }
}

sun.position.set(-110,170,-84);
function zone(begin,end){
 const tile=group(resort);tiles.push({tile,begin,end});return tile;
}
function land(begin){
 const end=begin+250,root=zone(begin,end),b=batch(root);
 const rows=begin===0?110:54,cols=124;
 const g=new T.PlaneGeometry(1,1,cols,rows),pos=g.attributes.position;
 const rgb=new T.BufferAttribute(new Float32Array(pos.count*3),3);
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  const z=begin+250*i/rows,x=(j-cols/2)*10;
  const y=surface(x,z),n=i*(cols+1)+j;
  const slope=abs(surface(x+3,z)-y)/3+abs(surface(x,z+3)-y)/3;
  const rim=sin(z*.072+x*.07)*.13+sin(z*.2+x*.02)*.08;
  const rock=smooth((slope-1+rim)/2);
  const c=new T.Color(0xe2f4ff).lerp(new T.Color(0x38527a),rock);
  if(z>4970&&z<5430&&hypot(x/121,(z-5210)/150)+.055*sin(x*.13+z*.09)<1)
   c.set(0x4cbbdc).lerp(new T.Color(0xd7feff),abs(rim)*1.35);
  pos.setXYZ(n,x,y,z);rgb.setXYZ(n,c.r,c.g,c.b);
 }
 g.setAttribute('color',rgb);g.computeVertexNormals();
 at(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})),root);
 for(let s of [-1,1]){
  for(let z=begin;z<end;z+=23+random()*32){
   const x=s*(295+random()*214),y=surface(x,z),w=32+random()*60,h=84+random()*225;
   b.add('rock',0x41608a,x,y,z,w,h,w*1.4,.15,.34,-s*.17);
   b.add('rock',0xcce8fa,x+s*.09*h,y+.48*h,z,w*.83,h*.59,w*1.16,.15,.34,-s*.17);
  }
  if(begin>=2500&&begin<3750){
   for(let z=begin;z<end;z+=4+random()*6){
    const x=centre(z)+s*(109+drawOffset(z)),y=surface(x,z);
    const h=62+random()*95;
    obstacle(x,z,12,10,y+h-25,'Ice wall');
    b.add('rock',random()>.5?0x71dbee:0x509fda,x,y-25,z,15,h,13,.08,0,-s*.08);
    b.add('rock',0xcaefff,x+s*5,y+h*.54-25,z,13,h*.5,13,.08,0,-s*.08);
   }
  }
  for(let z=begin;z<end;z+=8){
   const dense=z>3760&&z<6050;
   for(let j=0;j<(dense?24:6);j++){
    const v=z+random()*7,off=17+j*8+random()*7,x=s*(dense?off:135+random()*75);
    if(v<350||v>6750||random()>(dense?.73:.47))continue;
    if(v>5010&&v<5400&&abs(x)<139)continue;
    if(v>5550&&v<6060&&abs(off-53)<10)continue;
    if(v>5900&&v<6100&&off<32)continue;
    pine(b,x,v,7+random()*13);
   }
  }
 }
 b.finish();
}
function drawOffset(z){return 8*cos(z*.03)+10*random()}
const canyonTileStart=tiles.length;
obstacleArea='canyon';
for(let z=-250;z<7500;z+=250)land(z);
obstacleArea='shared';
for(const p of columns){
 const root=zone(p.z-50,p.z+50),y=surface(p.x,p.z)-40,h=p.top-y;
 const g=new T.CylinderGeometry(p.w*.12,p.w,h,7,4);
 const pos=g.attributes.position;
 for(let i=0;i<pos.count;i++){
  const t=pos.getY(i)/h+.5;
  const f=min(1.3,(1.08-t)*h/100)/max(.11,1-.88*t);
  pos.setX(i,pos.getX(i)*f);pos.setZ(i,pos.getZ(i)*f);
 }
 g.computeVertexNormals();
 at(new T.Mesh(g,mat(0x425d7d)),root,p.x,y+h/2,p.z);
 shape(root,'rock',0xcceafa,p.x,p.top-13,p.z,p.w*.52,18,p.w*.52);
 for(let j=0;j<5;j++)shape(root,'rock',j%2?0x6d94bb:0x92afc9,p.x+(random()-.5)*p.w,y+h*.32,p.z,p.w*.86,h*(.29+.18*random()),p.w*.98,.14,0,.09);
}
function arch(){
 const tile=zone(2000,2240),s=new T.Shape();
 s.moveTo(-136,-290);s.lineTo(-58,-290);s.lineTo(-58,0);
 s.absarc(0,0,58,PI,0,true);s.lineTo(58,-290);s.lineTo(136,-290);
 s.lineTo(136,45);s.lineTo(104,90);s.lineTo(47,73);s.lineTo(-33,85);s.lineTo(-96,124);s.lineTo(-136,64);s.closePath();
 const g=new T.ExtrudeGeometry(s,{depth:44,bevelEnabled:false,curveSegments:14});
 at(new T.Mesh(g,mat(0x48688b)),tile,0,archY,archZ-22);
 for(let j=0;j<26;j++){
  const a=PI*j/25;
  shape(tile,'rock',j%2?0x799bc0:0xa8c6dc,74*cos(a),archY+74*sin(a),archZ-19,14,13,10,.1,0,a);
 }
 for(const sign of [-1,1])for(let i=0;i<7;i++){
  const x=sign*(66+random()*65);
  shape(tile,'rock',0xc8eaff,x,archY+79+12*sin(x*.09),archZ,27,19+random()*20,39);
  shape(tile,'rock',0x7592b3,x,archY-61,archZ-16,16,110,16,.1,.1,.01);
 }
}
arch();
for(const tile of tiles.slice(canyonTileStart))tile.canyon=true;
const platform=zone(-30,45);
box(platform,navy,0,summit-1.25,-6,13,.4,16);
box(platform,white,0,summit-1.04,-6,13,.1,16);
for(const s of [-1,1]){
 const c=s<0?0x0873ef:red;
 for(let j=0;j<7;j++)box(platform,c,1.55*s,summit-.97,1.6-j*1.17,2,.04,.21);
 for(let j=0;j<4;j++)tube(platform,navy,s*6.45,summit-.3,1.5-j*3,.06,1.54);
 box(platform,navy,s*6.45,summit+.4,-3,.13,.14,9.12);
 tube(platform,navy,s*6.45,summit+1.5,1.5,.065,5);
 box(platform,c,s*6.45,summit+2.3,1.5,.65,3.4,.06);
 box(platform,white,s*6.45,summit+2.9,1.5,.67,.32,.07);
}
const hoops=markers.map(([z,x,w])=>{
 const root=zone(z-4,z+4);
 for(let k=0;k<16;k++){
  const geo=new T.TorusGeometry(w,1.08,5,9,tau/16-.021);
  at(new T.Mesh(geo,new T.MeshBasicMaterial({color:k%4?0xff8737:0xfffbdf})),root,x,lineY(z),z).rotation.z=k*tau/16;
 }
 return root;
});
const field=zone(goal-50,goal+50);
for(const [i,width] of [21,17,12,7,3].entries()){
 const disk=at(new T.Mesh(new T.CircleGeometry(width,72),new T.MeshBasicMaterial({color:[0x143651,white,0x14bfac,white,0xff612c][i]})),field,0,.06+.018*i,goal);
 disk.rotation.x=-PI/2;
}
for(const side of [-1,1]){
 tube(field,navy,side*23,4,goal, .08,8);
 for(let i=0;i<6;i++)box(field,i%2?white:red,side*23+.32*i,7.6-.1*i,goal,.37,.64-i*.06,.4);
}
function surroundings(r,showGates){
 sky.position.copy(camera.position);
 peaks.position.copy(camera.position);peaks.position.y-=235;
 for(const {tile,begin,end,canyon} of tiles)tile.visible=!(ridge&&canyon)&&begin<r.z+(ridge?2100:1350)&&end>r.z-(ridge?2100:1120);
 if(ridge){
  peaks.position.y=camera.position.y-1580-max(0,r.y)*.65;
  ridgeView(r);
 }
 for(const [i,g] of hoops.entries())g.visible=showGates&&abs(markers[i][0]-r.z)<1000;
}
