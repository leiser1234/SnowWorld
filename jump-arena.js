'use strict';
const T=THREE,V=T.Vector3,$=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({canvas:$('snow'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.08,1000);
const skyLight=new T.HemisphereLight(0xd9efff,0x92b4ea,1.63),sun=new T.DirectionalLight(0xffefd6,2.08);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:156});
sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.028;sun.shadow.bias=-.0002;
scene.add(skyLight,sun,sun.target);
scene.fog=new T.FogExp2(0xbed6f5,.0032);
let seed=1;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function at(o,p,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const group=(...a)=>at(new T.Group(),...a);
const allMats=new Map(),shapes={box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,12,9),tube:new T.CylinderGeometry(1,1,1,8),pine:new T.ConeGeometry(1,1,7),rock:new T.DodecahedronGeometry(1)};
function mat(c){
 if(c.isMaterial)return c;
 if(!allMats.has(c))allMats.set(c,new T.MeshLambertMaterial({color:c}));
 return allMats.get(c);
}
function shape(p,type,c,x,y,z,w,h,d){
 const o=at(new T.Mesh(shapes[type],mat(c)),p,x,y,z);
 o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;return o;
}
const box=(p,c,...args)=>shape(p,'box',c,...args),ball=(p,c,...args)=>shape(p,'ball',c,...args);
const tube=(p,c,x,y,z,r,h)=>shape(p,'tube',c,x,y,z,r,h,r);
const navy=0x0b2443,red=0xff4432,white=0xf5fbff,teal=0x02c8c4,yellow=0xffbd24;
const sky=at(new T.Mesh(new T.SphereGeometry(870,56,48),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{night:{value:0}},
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 ray;uniform float night;
 float hash(vec2 p){return fract(sin(dot(p,vec2(77.41,113.63)))*4813.31);}
 void main(){
 vec3 d=normalize(ray);
 float h=pow(smoothstep(-.24,.28,d.y),.64);
 vec3 day=mix(vec3(1.,.849,.663),vec3(.06,.435,.95),h);
 vec3 dusk=mix(vec3(.045,.108,.27),vec3(.001,.005,.036),h);
 float s=distance(d,normalize(vec3(-.46,.124,1.)));
 float star=hash(floor(d.xy*300.));
 dusk+=smoothstep(.997,1.,star)*.65*(1.-smoothstep(.05,.3,length(fract(d.xy*300.)-.5)));
 vec3 col=mix(day,dusk,night)+mix(vec3(.86,.51,.21),vec3(.08,.12,.28),night)*exp(-6.*s);
 col+=vec3(1.,.93,.82)*(1.-smoothstep(.031,.033,s));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
})),scene);
const peaks=group(scene);
const ridgeMaterials=[];
function skyline(){
 seed=451;
 for(let row=0;row<3;row++){
  const xyz=[],rgb=[],n=240,radius=600-row*87,profiles=[];
  for(let j=0;j<n;j++){
   const a=j*tau/n;
   const peak=.26+sin(a*9+row*4)*.086+cos(a*17-row)*.061+.09*random()+.04*sin(a*32);
   profiles.push(peak-row*.135);
  }
  function vert(i,k){
   const a=(i+sin(i*3.5+k)*.28+k*.47)*tau/n,r=radius-k*19;
   return [r*sin(a),radius*(profiles[i%n]*(1-k*.075)-k*.072+.04*sin(i*3+k)*Math.min(1,k)),r*cos(a)];
  }
  function tri(a,b,c,l){
   const light=sin(a[0]*.128+a[2]*.322)>.08;
   let color=new T.Color(l<1.6&&random()>.09?light?0xf8fbff:0xafcce4:light?0x90acc9:0x6789aa);
   color.lerp(new T.Color(0xc5ddee),.40-row*.112+clamp(l*.045,0,.44));
   for(const v of [a,b,c]){xyz.push(...v);rgb.push(...color.toArray())}
  }
  for(let i=0;i<n;i++)for(let k=0;k<11;k++){
   const a=vert(i,k),b=vert(i+1,k),c=vert(i,k+1),d=vert(i+1,k+1);
   tri(a,b,c,k);tri(b,d,c,k+.45);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});ridgeMaterials.push(m);
  at(new T.Mesh(g,m),peaks);
 }
}
skyline();peaks.scale.y=.58;
const owned=[];
function banner(parent,text,x,y,z,w,h,bg='#10284a',ink='white',detail=false){
 const canvas=document.createElement('canvas');canvas.width=w<1?222:1024;canvas.height=160;
 const ctx=canvas.getContext('2d');if(bg!=='#e3f3fc'){ctx.fillStyle=bg;ctx.fillRect(0,0,1024,160);}
 ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font='italic 1000 96px Arial';ctx.fillText(text,canvas.width*.5,88,detail?730:canvas.width-24);
 if(detail)for(const s of [0,1])for(let i=0;i<3;i++)for(let j=0;j<4;j++)if((i+j)%2===0)ctx.fillRect(s*904+i*40,j*40,40,40);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
 const g=new T.PlaneGeometry(w,h);owned.push(m,tex,g);
 const mesh=at(new T.Mesh(g,m),parent,x,y,z);mesh.rotation.y=PI;return mesh;
}

const course=group(scene),azure=0x1362c0,steel=0x6585a7,ice=0xc3e4fc,coral=0xff442b;
const tinted=0x193862;
function slope(z){return atan(grade(z))}
function plank(p,c,x,y,z,w,h,d,theta=slope(z)){
 const o=box(p,c,x,y,z,w,h,d);o.rotation.x=theta;return o;
}
// Smooth ribbons use the same cross sections as the physical hill.
function strip(z0,z1,x,w,dy,color,step=1){
 const vs=[],indices=[];
 for(let j=0,n=Math.ceil((z1-z0)/step);j<=n;j++){
  const z=mix(z0,z1,j/n),y=hill(z)+dy;
  for(let side of [-1,1])vs.push(x+w/2*side,y,z);
  let k=j*2;if(j)indices.push(k-2,k,k+1,k-2,k+1,k-1);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex(indices);g.computeVertexNormals();
 const m=at(new T.Mesh(g,mat(color)),scene);m.receiveShadow=true;
}
strip(-90,-.001,0,4.2,0,white,.4);strip(0,301,0,39,0,0xecf6ff,.5);
const beam=group(scene,0,hill(startZ),startZ);
box(beam,navy,0,.535,-.24,3.97,.16,.27);
box(beam,coral,0,.632,-.24,3.96,.05,.28);
for(const s of [-1,1]){
 strip(-90,-.001,s*.185,.17,.009,0x84b0d8,.4);
 for(const u of [-1,1])strip(-90,-.001,s*.185+u*.1,.034,.017,ice,.4);
 strip(-90,-.001,s*1.55,.12,.013,azure,.4);
 for(let z=-89;z<0;z+=2){
  const m=z+1,y=hill(m),angle=slope(m),len=2.04/cos(angle),x=s*2;
  plank(course,steel,x,y+.39,m,.124,.88,len,angle);
  plank(course,navy,x,y+.78,m,.18,.185,len,angle);
  plank(course,z<-7?ice:coral,x,y+.91,m,.19,.065,len,angle);
  plank(course,white,x,y+.27,m,.146,.42,len,angle);
  plank(course,navy,x*.94,y-.48,m,.24,.86,len,angle);
  plank(course,steel,0,y-.275,m,4.12,.34,len,angle);
  box(course,steel,x,y+.45,z,.19,.95,.12);
  if(z%10===-9){
   for(let dx of [-1,1])box(course,steel,dx*1.73,y-12,m,.34,24,.4);
   plank(course,azure,x*.94,y+.27,m,.07,.19,len,angle);
  }
 }
 for(let z=-75;z<=-4;z+=5){
  plank(course,z>-10?coral:yellow,s*1.2,hill(z)+.026,z,.42,.012,.16);
 }
 for(let z=1;z<256;z+=3){
  const x=s*15,y=hill(z);
  plank(course,white,x,y+.52,z,.24,1.15,3.065/cos(slope(z)));
  plank(course,(z%12===1?red:azure),x,y+1.07,z,.26,.14,3.07/cos(slope(z)));
  box(course,steel,x,y+.65,z,.26,1.34,.13);
 }
 strip(1,169,s*13,.13,.018,azure);
 for(let z=-75;z<170;z+=14){
  const y=hill(z),x=s*(z<0?3.5:16.8);
  tube(course,steel,x,y-2,z,.067,14);
  box(course,navy,x,y+5,z,.85,.46,.28);
  for(let j=-1;j<=1;j++)box(course,0xffefb6,x+j*.25,y+5,z-.156,.19,.33,.04);
 }
}
for(let n=40;n<=170;n+=5){
 const z=atMetres(n),theta=slope(z),y=hill(z),c=n===120?coral:n%10?0x8cb0c8:0x407bbc;
 if(n%10===0)plank(course,c,0,y+.025,z,19,.016,n===120?.34:.105);
 for(let s of [-1,1]){
  plank(course,c,s*11.5,y+.03,z,3.25,.025,.16);
  if(n%10===0){
   const m=banner(scene,String(n),s*10.42,y+.049,z-1.42*cos(theta),4.4,2.42,'#e3f3fc',n===120?'#dc3418':'#1d67ae');
   m.position.y+=1.42*sin(theta);m.material.transparent=true;m.material.depthWrite=false;
   m.material.map.anisotropy=8;m.rotation.set(-PI/2-theta,PI,0,'YXZ');
  }
 }
}
plank(course,azure,0,hill(atMetres(137))+.05,atMetres(137),26,.03,.24);
const pennants=[];
for(let i=0;i<10;i++){
 const z=6+i*13,x=(i%2?1:-1)*13.6,y=hill(z);
 tube(course,navy,x,y+2,z,.054,4.5);
 const p=group(scene,x,y+4,z);
 box(p,i%2?yellow:coral,1,0,0,2,.24,.05);
 box(p,white,.53,0,0,.22,.25,.06);pennants.push(p);
}
function pine(x,y,z,h){
 tube(course,0x523e38,x,y+h*.24,z,h*.04,h*.48);
 const green=random()>.5?0x174758:0x0e384c;
 for(let l=0;l<3;l++){
  let r=(.232-.043*l)*h,b=y+h*(.38+.197*l);
  shape(course,'pine',green,x,b,z,r,.45*h,r);
  shape(course,'pine',l===2?white:0xd8edff,x,b+h*.057,z,r*.887,h*.397,r*.887);
 }
}
function ground(z){return z<0?hill(z)-12-Math.min(14,-z*.24):hill(z)-.4}
function valley(x,z){
 const d=Math.max(0,abs(x)-26);
 return ground(z)+d*(.27+.17*cos(z*.043+x*.026))+.00064*d*d+Math.max(z-266,0)*.16;
}
seed=4821;
for(const s of [-1,1]){
 for(let i=-110;i<370;i+=5){
  const z=i+2.5,y=ground(z),theta=atan((ground(i)-ground(i+5))/5);
  plank(course,0xd9edff,s*28,y-1.15,z,56,2,5.25/cos(theta),theta);
 }
 const pts=[],idx=[];
 for(let j=0;j<=65;j++)for(let k=0;k<=28;k++){
  const z=j*8-114,x=s*(21+k*10),n=j*29+k;
  pts.push(x,valley(x,z)-.3,z);
  if(j&&k)idx.push(n,n-1,n-29,n-1,n-30,n-29);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();
 const snowfield=at(new T.Mesh(geo,new T.MeshLambertMaterial({color:0xd5ebfc,side:T.DoubleSide})),scene);snowfield.receiveShadow=true;
 for(let i=0;i<1140;i++){
  let x=s*(10+random()**1.5*215),z=-95+random()*468;
  if(z>0&&abs(x)<(z>55&&z<250?42:19))continue;
  if(z>220&&z<305&&abs(x)<100)continue;
  pine(x,valley(x,z)-1.25,z,4+random()*11);
 }
 for(let i=0;i<35;i++){
  const x=s*(19+random()*137),z=240+random()*109,y=valley(x,z),h=3+random()*9;
  box(course,i%2?0xeab688:0xabbace,x,y+h/2,z,10,h,9);
  for(let sign of [-1,1])box(course,white,x+sign*2.7,y+h+.8,z,6.6,.51,10).rotation.z=-sign*.48;
  for(let u=-3;u<=3;u+=2)box(course,tinted,x+u,y+h*.55,z-4.55,.89,1.5,.2);
 }
 // The stepped stands wrap both sides of the outrun.
 for(let j=0;j<9;j++){
  const z=93+j*16;
  for(let k=0;k<6;k++){
   let x=s*(18+k*1.3),y=hill(z)+k*.92;
   plank(course,navy,x,y-.61,z,1.36,1.12,16.2/cos(slope(z)));
   for(let i=0;i<16;i++){
    let d=z+i-7.5,b=hill(d)+k*.92;
    box(course,[red,teal,white,azure,yellow,steel][Math.floor(random()*6)],x,b+.52,d,.56,1,.56);
    ball(course,random()>.55?0xe7b393:navy,x,b+1.22,d,.25,.26,.26);
   }
  }
  const panel=banner(scene,j%3?'SNOWWORLD':'K 120',s*16.45,hill(z)+1.8,z,14,1.62,j%2?'#134ab2':'#112947');
  panel.rotation.set(0,-s*PI/2,-s*slope(z),'YXZ');
 }
}
for(let i=0;i<4;i++){
 const z=47+i*8,y=hill(z),x=21;
 box(course,steel,x,y+4,z,6,13,7.4);box(course,navy,x,y+11,z,7,3,7.4);
 box(course,ice,x,y+11.45,z,7.15,1.29,7.6);box(course,white,x,y+13,z,8,.32,8);
}
box(course,0xd8e9fc,0,hill(300)-1.2,413,64,2,250);
const arena=banner(scene,'SNOWWORLD    /    K 120',0,hill(234)+4.2,234,28,4.4,'#102c59','#ffffff',true);
for(let x of [-13,13])box(course,navy,x,hill(234)+3,234,.46,6,.5);
// Merge static objects by shape and use per-instance colors.
course.updateMatrixWorld(true);
for(const geo of Object.values(shapes)){
 const objects=course.children.filter(o=>o.geometry===geo);
 if(!objects.length)continue;
 const basicGeo=geo===shapes.ball?new T.SphereGeometry(1,6,4):geo;
 const mesh=at(new T.InstancedMesh(basicGeo,new T.MeshLambertMaterial(),objects.length),scene);
 objects.forEach((o,i)=>{mesh.setMatrixAt(i,o.matrixWorld);mesh.setColorAt(i,o.material.color)});
 mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
}
scene.remove(course);course.clear();

const root=group(scene),body=group(root),head=group(body,0,.703,.05),limbs=[];
const suit=new T.MeshLambertMaterial({color:0xeb3320});
ball(body,suit,0,.26,0,.245,.37,.157);
ball(body,navy,0,.012,0,.233,.149,.151);
ball(body,white,0,.33,0,.257,.228,.172);
const bib=banner(body,'01',0,.325,-.178,.253,.19,'#f5fbff','#122b4d');
box(body,azure,0,.446,-.142,.26,.058,.07);
ball(head,navy,0,-.008,.021,.178,.176,.176);
ball(head,white,0,.074,.003,.193,.162,.204);
ball(head,coral,0,.098,.002,.045,.145,.211);
ball(head,0x088acf,0,.013,.15,.185,.079,.079);
box(head,navy,0,.045,-.15,.31,.057,.086);
// Sweep a rounded section from tail to shovel. The top rises continuously
// through the last 30 cm, while the outline tapers to a narrow curved tip.
function jumpingSki(){
 const stations=[[-1.075,.002],[-1.072,.029],[-1.063,.05],[-1.046,.06],[-1.02,.064],
  [-.98,.064],[-.898,.064],[-.89,.064],[-.85,.064],[-.842,.064],[-.40,.06],[0,.057],[.48,.06],
  [.802,.064],[.81,.064],[.858,.064],[.866,.064],[1.105,.066]];
 for(let j=1;j<=22;j++){
  const u=j/22;
  stations.push([1.105+.323*u,.066*(1-.978*Math.pow(u,3.9))]);
 }
 const v=[],color=[],idx=[],rings=16;
 for(let i=0;i<stations.length;i++){
  const [z,w]=stations[i],u=clamp((z-1.105)/.323),tail=clamp((-z-1.016)/.059);
  const y=.009+.143*u**2.4+.013*tail*tail;
  const half=(.012+.006*exp(-z*z*4))*(1-.55*u);
  const paint=z>1.235||z<-.98?coral:z>=-.89&&z<=-.85||z>=.81&&z<=.858?navy:yellow;
  for(let j=0;j<rings;j++){
   const a=j*tau/rings,dx=cos(a),dy=sin(a);
   v.push(w*Math.sign(dx)*abs(dx)**.37,y+half*Math.sign(dy)*abs(dy)**.48,z);
   const c=new T.Color(dy>.24?paint:dy<-.65?0x13213a:0x274366);
   color.push(c.r,c.g,c.b);
   if(i){
    const a=(i-1)*rings+j,b=(i-1)*rings+(j+1)%rings;
    idx.push(a,b,a+rings,b,b+rings,a+rings);
   }
  }
 }
 const tip=(stations.length-1)*rings;
 for(let i=1;i<rings-1;i++)idx.push(0,i+1,i,tip,tip+i,tip+i+1);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));
 g.setIndex(idx);g.computeVertexNormals();return g;
}
const skiGeometry=jumpingSki(),skiPaint=new T.MeshPhongMaterial({vertexColors:true,shininess:39});
function gear(ski,ankle){
 const blade=at(new T.Mesh(skiGeometry,skiPaint),ski);
 blade.castShadow=blade.receiveShadow=true;
 // Low heel pad, twin rails and a transverse toe pin.
 ball(ski,navy,0,.034,-.072,.059,.014,.071);
 for(const s of [-1,1]){
  box(ski,steel,s*.043,.032,.062,.018,.015,.232);
  ball(ski,navy,s*.054,.054,.141,.018,.029,.044);
 }
 tube(ski,steel,0,.065,.146,.012,.14).rotation.z=PI/2;
 ball(ski,coral,0,.049,.181,.049,.022,.038);
 // The toe stays pinned as the heel lifts in flight.
 ball(ankle,navy,0,-.045,-.115,.074,.035,.156);
 ball(ankle,0x192d49,0,-.017,-.116,.073,.067,.148);
 ball(ankle,navy,0,.037,-.183,.077,.091,.084);
 tube(ankle,white,0,.054,-.183,.079,.029);
 tube(ankle,coral,0,.09,-.183,.078,.015);
 for(let i=0;i<2;i++)ball(ankle,steel,0,.027+i*.015,-.062-i*.044,.065,.011,.014);
}

for(const s of [-1,1]){
 const ski=group(root),ankle=group(root),knee=ball(root,navy,0,0,0,.105,.101,.103);
 const thigh=tube(root,navy,0,0,0,.105,1),leg=tube(root,suit,0,0,0,.09,1);
 gear(ski,ankle);
 const arm=group(body,s*.235,.465,0);
 ball(arm,suit,0,-.135,0,.088,.216,.092);
 tube(arm,white,0,-.252,0,.084,.065);
 const elbow=group(arm,0,-.3,0);
 ball(elbow,suit,0,-.108,0,.073,.18,.084);
 const hand=group(elbow,0,-.269,0);
 ball(hand,navy,0,-.04,0,.063,.114,.048);
 ball(hand,navy,-s*.05,-.021,.038,.022,.064,.026);
 limbs.push({s,ski,ankle,knee,thigh,leg,arm,elbow,hand});
}
const up=new V(0,1,0),temp=new V();
function link(o,a,b){
 o.position.lerpVectors(a,b,.5);temp.subVectors(b,a);
 o.scale.y=temp.length();o.quaternion.setFromUnitVectors(up,temp.normalize());
}
const powder=at(new T.InstancedMesh(shapes.rock,mat(white),40),root);powder.frustumCulled=false;
const helper=new T.Object3D();
// Elbow bend is solved from shoulder and glove targets in torso space.
// Preserve the lengths of both segments as the hands reach the helmet.
const armDown=new V(0,-1,0);
function reachHand(arm,elbow,target,bend,weight){
 const dir=target.sub(arm.position),len=clamp(dir.length(),.05,.608);
 dir.normalize();
 bend.addScaledVector(dir,-bend.dot(dir)).normalize();
 const along=(.30**2-.309**2+len*len)/(2*len);
 const upper=bend.multiplyScalar(Math.sqrt(Math.max(0,.30**2-along**2))).addScaledVector(dir,along);
 const qa=new T.Quaternion().setFromUnitVectors(armDown,upper.clone().normalize());
 const fore=dir.multiplyScalar(len).sub(upper).normalize().applyQuaternion(qa.clone().invert());
 const qe=new T.Quaternion().setFromUnitVectors(armDown,fore);
 arm.quaternion.slerp(qa,weight);elbow.quaternion.slerp(qe,weight);
}
function pose(r){
 const air=r.phase==='air',run=r.run>0;
 const seated=1-smooth(r.time/.46),launch=r.jumpAge===null?0:smooth((r.jumpAge+r.flight)/.225);
 const fall=r.crash?smooth(r.run/.42):0;
 const glide=smooth(r.flight/.45)*(1-r.flare)*(.64+.36*r.tuck)*(1-fall);
 const crouch=r.tuck*(1-launch)*(1-seated)*(1-smooth(r.flight/.25))*(1-r.flare);
 const landing=r.flare*(1-smooth((r.run-.72)/1.4)),cp=run?sin(PI*clamp(r.run/.56)):0;
 const balance=run&&!r.crash?smooth(r.run/.14)*(1-smooth((r.run-1.06)/.48)):0;
 const finish=smooth((r.run-1.15)/1.06),react=smooth((r.run-1.48)/.36);
 // The left arm acknowledges the stands, following the right-hand pumps on big jumps.
 const saluteTime=r.run-(r.reaction==='pumps'?3.79:1.72);
 const salute=(r.reaction==='salute'||r.reaction==='pumps')?
  smooth(saluteTime/.46)*(1-smooth((saluteTime-.88)/.56)):0;
 const tele=landing;
 const theta=r.z<0?slope(r.z):air?mix(mix(.193,.12-r.pitch*.5,smooth(r.flight/.34)),slope(r.z),r.flare):slope(r.z);
 root.position.set(-r.x,r.y+.036,r.z);
 root.rotation.set(theta,-r.yaw*(air?1:1-smooth(r.run*.5)),r.roll*(air?1:0),'YXZ');
 const hip=.987-.44*seated-.34*crouch-.251*landing-.153*cp-.415*glide;
 body.position.set(0,mix(hip,.14,fall),mix(-.54*seated-.276*crouch+.62*glide-.07*landing,-.56,fall));
 const tilt=-.44*seated+.93*crouch+.19*(1-seated)+glide*(1.09-.61*r.pitch)-.2*landing-.17*cp-.12*finish;
 body.rotation.set(mix(tilt,-.31+.14*finish,fall),salute*.27,run?r.roll-.14*fall:0);
 head.rotation.x=-.76*(body.rotation.x+theta)+.11+(r.reaction==='head'?.26*react:0)+.15*fall;
 head.rotation.y=salute*.57;
 for(const {s,ski,ankle,knee,thigh,leg,arm,elbow,hand} of limbs){
  const j=s>0?0:2,extend=r.arms[j],press=r.arms[j+1];
  const x=s*(.185+.105*glide+.035*landing+.094*fall),offset=s*(tele*.292+fall*.122);
  ski.position.set(x,.012,offset);
  ski.rotation.set(s*r.spin*.07*glide+sin(32*r.time+s)*.015*abs(r.air.gust)*glide,s*(.193*glide+.04*finish+.20*fall),0);
  ankle.position.set(0,.067,.146).applyQuaternion(ski.quaternion).add(ski.position);
  ankle.quaternion.copy(ski.quaternion);ankle.rotateX(.55*glide+(s<0?.21*landing:0));
  const joint=new V(0,.05,-.175).applyQuaternion(ankle.quaternion).add(ankle.position);
  const pelvis=new V(s*.118,0,0).applyQuaternion(body.quaternion).add(body.position);
  const mid=knee.position.lerpVectors(pelvis,joint,.5),dir=temp.subVectors(pelvis,joint);
  const bend=Math.sqrt(Math.max(0,.445**2-dir.lengthSq()*.25));
  mid.add(new V(0,-dir.z,dir.y).normalize().multiplyScalar(bend));
  link(thigh,pelvis,mid);link(leg,mid,joint);
  const reach=glide*(.13+.68*extend+.12*abs(press));
  const flail=air&&r.panic&&!r.flare;
  const spread=mix(.11+reach+.71*landing,1.54+s*.085*sin(7*r.run),balance);
  arm.rotation.set(flail?sin(14*r.time+s)*1.6:.26*crouch-.54*seated-.35*press*glide-.18*landing,0,s*(flail?1.46+cos(14*r.time+s):spread),'ZXY');
  elbow.rotation.set(-.19-.52*seated-.23*glide*clamp(-press)-.14*landing,0,0);
  if(fall){
   arm.rotation.z=s*mix(spread,1.24,fall);
   arm.rotation.x=mix(arm.rotation.x,.59,fall);
  }
  hand.rotation.x=(-press*.83+.1*r.air.gust*sin(33*r.time+s))*(1-r.flare);
  hand.rotation.y=s*(.5+extend*.52*(1-r.flare));
  const fist=s===-1&&r.reaction==='pumps'?react*(1-smooth((r.run-3.47)/.43)):0;
  hand.scale.set(1+.27*fist,1-.29*fist,1+.59*fist);
  if(salute&&s===1){
   reachHand(arm,elbow,new V(.556,.949,.157),new V(.92,-.53,.16),salute);
   hand.rotation.y=mix(hand.rotation.y,-.22,salute);
   hand.rotation.x=mix(hand.rotation.x,-.18,salute);
  }else if(react&&r.reaction==='pumps'&&s===-1){
   // Anatomical right, three strokes from the chest outward and back.
   const t=clamp((r.run-1.88)/1.59),p=(1-cos(3*tau*t))*.5;
   reachHand(arm,elbow,new V(-.295-.216*p,.613+.21*p,.273+.042*p),new V(-.46,-1,.16),fist);
  }else if(react&&r.reaction==='head'){
   reachHand(arm,elbow,new V(s*.15,.877,.109),new V(s,.03,.52),react);
  }
 }
 powder.visible=run&&r.v>2;
 if(powder.visible){
  for(let i=0;i<40;i++){
   let q=(r.time*2.94+i*.618)%1,puff=.23+cp*.4+fall*.42;
   helper.position.set((i%2?1:-1)*(.23+q*puff),puff*q*(1-q)*3,-q*2.95);
   helper.scale.setScalar(.076*puff*(1-q));helper.updateMatrix();powder.setMatrixAt(i,helper.matrix);
  }
  powder.instanceMatrix.needsUpdate=true;
 }
}

function draw(r,menu,replay=false){
 const w=innerWidth,h=innerHeight,narrow=w<780;
 if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h||camera.aspect!==w/h){
  renderer.setSize(w,h);camera.aspect=w/h;
 }
 beam.visible=r.time<.24;pose(r);
 for(const [i,p] of pennants.entries()){
  p.rotation.y=PI/2-r.air.cross*.42+.1*sin(r.time*5+i);
  p.rotation.z=-.39+.07*sin(r.time*6+i)+.09*abs(r.air.cross);
 }
 const x=-r.x,y=r.y,z=r.z,fly=smooth(r.flight/.76)*(1-smooth(r.run/.8));
 const end=smooth((r.run-.42)/1.54);
 camera.clearViewOffset();camera.fov=menu?57:61+(narrow?10:0);
 if(menu||r.phase==='beam'&&!replay){
  camera.position.set(-.89,y+3.53,z-2.78);camera.lookAt(.22,y+1.03,z+.60);
  if(menu)camera.setViewOffset(w,h,narrow?0:-w*.167,narrow?h*.30:0,w,h);
 }else if(replay){
  const open=smooth((z+2)/13),soar=smooth(r.flight/.86)*(1-smooth(r.run/.75));
  const d=mix(2.72,5.3+soar*2.3,open);
  camera.position.set(x+d,y+mix(3.28,1.85,open),z-mix(.42,1.32,open));camera.lookAt(x,y+.54,z+.13);
 }else{
  const d=3.85+fly*1.27-end*.86,angle=PI*.92*end;
  const zz=z-d*cos(angle),groundY=hill(zz);
  const cy=Math.max(groundY+1.52,y+1.99+d*.54*fly);
  camera.position.set(x+d*sin(angle),cy,zz);
  camera.lookAt(x,y+.73-fly*.37+end*(r.crash?-.25:.14),z+.12);
  const shift=smooth((r.run-.24)/.36);
  if(shift)camera.setViewOffset(w,h,narrow?0:-w*.17*shift,narrow?h*.22*shift:0,w,h);
 }
 camera.updateProjectionMatrix();
 peaks.position.copy(camera.position);sky.position.copy(camera.position);
 sun.position.set(x+28,y+48,z-22);sun.target.position.set(x,y,z);
 renderer.render(scene,camera);
}
