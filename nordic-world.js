'use strict';
// SnowWorld Racing shared scenery, helpers and skyline adapted for Biathlon.
const {PI,sin,cos,abs,min,max,sqrt}=Math,tau=2*PI,clamp=Nordic.clamp;
const T=THREE,V=T.Vector3,$=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({canvas:$('snow'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.autoClear=true;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.08,1000);
const skyLight=new T.HemisphereLight(0xd9efff,0xadb7e3,1.82),sun=new T.DirectionalLight(0xffedd6,1.97);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:156});
sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.028;sun.shadow.bias=-.0002;
scene.add(skyLight,sun,sun.target);
scene.fog=new T.FogExp2(0xcadfee,.0078);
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
 float s=distance(d,normalize(vec3(-.357,.048,1.)));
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
skyline();peaks.scale.y=.83;
const ice=0xbcdff6,pine=0x165162,cedar=0x124456,hot=0xf4592d,steel=0x51718b;
const lights=new T.MeshBasicMaterial({color:0xfff2be});
function banner(parent,text,x,y,z,w,h,bg='#10284a',ink='white',detail=false){
 const canvas=document.createElement('canvas');canvas.width=w<1?222:1024;canvas.height=160;
 const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,1024,160);
 ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font='italic 1000 96px Arial';ctx.fillText(text,canvas.width*.5,88,detail?730:canvas.width-24);
 if(detail)for(const s of [0,1])for(let i=0;i<3;i++)for(let j=0;j<4;j++)if((i+j)%2===0)ctx.fillRect(s*904+i*40,j*40,40,40);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
 const g=new T.PlaneGeometry(w,h);
 const mesh=at(new T.Mesh(g,m),parent,x,y,z);mesh.rotation.y=PI;mesh.renderOrder=1;return mesh;
}
function batch(parent){
 const pieces=new Map(),helper=new T.Object3D();
 return {
  add(kind,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   const key=kind+(c.uuid||c);
   if(!pieces.has(key))pieces.set(key,{kind,c,parts:[]});
   helper.position.set(x,y,z);helper.rotation.set(rx,ry,rz,'YXZ');helper.scale.set(w,h,d);helper.updateMatrix();
   pieces.get(key).parts.push(helper.matrix.clone());
  },
  finish(){
   for(const {kind,c,parts} of pieces.values()){
    const o=at(new T.InstancedMesh(shapes[kind],mat(c),parts.length),parent);
    parts.forEach((matrix,i)=>o.setMatrixAt(i,matrix));
    o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();
   }
  }
 };
}
function chalet(b,x,y,z){
 b.add('box',0x6a4233,x,y+1,z,7,8,6);
 for(const s of [-1,1]){
  b.add('box',navy,x+s*2,y+5.4,z,4.9,.33,7.4,0,0,-s*.48);
  b.add('box',white,x+s*2,y+5.62,z,4.91,.29,7.43,0,0,-s*.48);
 }
 b.add('box',0x813b33,x+2,y+5.99,z+1,.68,2.14,.8);
 for(const a of [-2.18,0,2.18]){
  b.add('box',lights,x+a,y+3.14,z-3.04,1.26,1.34,.12);
  b.add('box',white,x+a,y+2.47,z-3.12,1.52,.147,.41);
  for(const s of [-1,1]){
   b.add('box',lights,x+3.52*s,y+2.52,z+a,.12,1.21,1.14);
   b.add('box',white,x+3.56*s,y+1.91,z+a,.33,.17,1.32);
  }
  b.add('box',lights,x+a,y+2.53,z+3.04,1.22,1.34,.12);
  b.add('box',white,x+a,y+1.86,z+3.12,1.52,.147,.41);
 }
}

// Stadium and trails
function place(o,c,d,l=0,y=0){
 const t=c.at(d,l);o.position.set(t.x,t.y+y,t.z);
 o.rotation.set(-Math.atan(t.grade),Math.atan2(t.dx,t.dz),0,'YXZ');return o;
}
function groundMesh(root,n,m,getPoint,material,repeat=1){
 const pos=[],uv=[],colors=[],index=[];
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
  const [x,y,z,c]=getPoint(i,j);
  pos.push(x,y,z);uv.push(j/m,i/n*repeat);colors.push(...new T.Color(c).toArray());
  const k=i*(m+1)+j;
  if(i&&j)index.push(k-m-2,k-1,k,k-m-2,k,k-m-1);
 }
 const g=new T.BufferGeometry();
 for(const [name,a,w] of [['position',pos,3],['color',colors,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,w));
 g.setIndex(index);g.computeVertexNormals();
 const o=at(new T.Mesh(g,material),root);o.receiveShadow=true;
}
function snowTexture(){
 const c=document.createElement('canvas');c.width=c.height=512;
 const pen=c.getContext('2d');pen.fillStyle='#f4fcff';pen.fillRect(0,0,512,512);
 for(let i=0;i<512;i+=4){
  pen.fillStyle=i<49||i>463?'#d1e3f6':'#e9f4fc';pen.fillRect(i,0,1,512);
 }
 for(let i=0;i<2400;i++){
  const x=random()*512,y=random()*512;
  pen.strokeStyle=i%2?'#fff9':'#508aba17';pen.beginPath();pen.moveTo(x,y);pen.lineTo(x+random()*8-4,y+random()*38);pen.stroke();
 }
 for(const x of [70,86,426,442]){
  pen.fillStyle='#b2d0e5';pen.fillRect(x,0,4,512);pen.fillStyle='#fff';pen.fillRect(x+1,0,3,512);
 }
 for(const x of [34,474]){
  pen.fillStyle='#249bba';pen.fillRect(x,0,4,355);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapT=T.RepeatWrapping;t.anisotropy=8;
 return t;
}
const trailMat=new T.MeshLambertMaterial({map:snowTexture(),side:T.DoubleSide,vertexColors:true});
const landMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
function frozenLake(){
 const c=document.createElement('canvas');c.width=c.height=1024;
 const g=c.getContext('2d'),wash=g.createLinearGradient(0,0,300,1024);
 wash.addColorStop(0,'#9fcfdf');wash.addColorStop(.45,'#82bfd6');wash.addColorStop(1,'#a7d9eb');
 g.fillStyle=wash;g.fillRect(0,0,1024,1024);
 let n=878;const rnd=()=>((n=n*16807%2147483647)/2147483647);
 for(let i=0;i<2100;i++){
  const x=rnd()*1024,y=rnd()*1024,r=16+540*rnd(),a=rnd()*tau;
  g.strokeStyle=i%3?'rgba(247,255,255,.14)':'rgba(34,105,143,.09)';
  g.lineWidth=.25+rnd()*.75;g.beginPath();g.arc(x,y,r,a,a+.06+rnd()*.55);g.stroke();
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return new T.MeshPhongMaterial({map:t,specular:0x486677,shininess:32});
}
function landscape(root,c,b,skating=false){
 const W=c.id===2?333:c.id?270:214,X=-70,Z=-99;
 const near=new Float32Array(W*W).fill(1e8),base=new Float32Array(W*W);
 for(const s of c.samples){
  const x=s.x-X,z=s.z-Z;
  for(let i=max(0,Math.floor(x)-32);i<min(W,x+32);i++)for(let j=max(0,Math.floor(z)-32);j<min(W,z+32);j++){
   const k=j*W+i,dist=(i-x)**2+(j-z)**2;
   if(dist<near[k]){near[k]=dist;base[k]=s.y}
  }
 }
 const lake=c.id===2?[109,20,41,25]:c.id?[63,26,33,24]:[36,13,19,15];
 function field(x,z){
  const k=Math.round(z-Z)*W+Math.round(x-X),r=sqrt(near[k]),edge=Nordic.ease((r-4)/14);
  const wave=1.6*sin(x*.21+z*.065)+1.8*cos(z*.17)+2;
  let y=base[k]*(1-Nordic.ease((r-14)/17))+edge*wave-.16;
  if(x<0&&abs(z)<25)y=-.15;
  const pond=((x-lake[0])/lake[2])**2+((z-lake[1])/lake[3])**2;
  if(pond<2.25&&z>0&&x>lake[0])y+=(min(y,0)-y)*Nordic.ease((2.25-pond)/.96)*Nordic.ease((r-4)/9);
  y+=(min(y,-1.9)-y)*Nordic.ease((1.32-pond)/.52)*Nordic.ease((r-5)/5);
  if(skating){
   // A shallow near bank keeps the tracking camera clear of snow and branches.
   const shore=max(0,sqrt(pond)-1);
   const slope=z>12?3.3:6;
   y=clamp(y,-.94+min(.5,shore*.46),-.88+shore*slope);
  }
  if(!c.id&&pond<1.13)y=-1.95+(y+1.95)*Nordic.ease((pond-.92)/.21);
  return [y,r,pond];
 }
 groundMesh(root,W-1,W-1,(i,j)=>{
  const x=j+X,z=i+Z,[h,r]=field(x,z);
  return [x,h,z,r<4?0xc4dfed:r<7?white:0xe5f2ff];
 },landMat);
 const water=at(new T.Mesh(new T.PlaneGeometry(lake[2]*2.4,lake[3]*2.4),frozenLake()),root,lake[0],-1.16,lake[1]);water.rotation.x=-PI/2;water.receiveShadow=true;
 // Preserve the original random sequence for the trees and chalets.
 for(let i=0;i<52*4;i++)random();
 if(!skating)groundMesh(root,c.length*2,10,(i,j)=>{
  const l=(j-5)*.8,t=c.at(i/2,l);
  return [t.x,t.y-(abs(l)>3.4?.18:0),t.z,abs(l)>3.4?0xb4d4eb:0xffffff];
 },trailMat,c.length/7);
 for(let x=-51;x<(c.id===2?246:c.id?161:111);x+=4.3)for(let z=-79;z<(c.id===2?155:c.id?111:84);z+=4.3){
  const u=x+random()*3.6,v=z+random()*3.6,[y,r,pond]=field(u,v);
  if(u< -27&&abs(v)<17||r<7||pond<1.36||pond<2.25&&v>0&&u>lake[0]||u<18&&u>-26&&abs(v)<23||random()<.23)continue;
  const h=(4+random()*8)*min(1,r/13);
  if(skating&&v>18&&u>11&&u<61){
   // Consume the same random values as the full course.
   if(!(r>12&&r<22&&random()<.035)&&random()>=.1)random();
   continue;
  }
  if(r>12&&r<22&&random()<.035){chalet(b,u,y,v);continue}
  if(random()<.1){b.add('rock',0x8199af,u,y-.2,v,2.5,1.85,1.9);b.add('rock',white,u,y+.65,v,2.4,1.4,1.82);continue}
  b.add('box',0x674036,u,y+h*.12,v,h*.045,h*.55,h*.045);
  const green=random()<.5?pine:cedar;
  for(let level=0;level<4;level++){
   const radius=h*(.224-.036*level),m=y+h*(.325+level*.17);
   b.add('pine',green,u,m,v,radius,h*.41,radius);
   b.add('pine',white,u,m+h*.056,v,radius*.91,h*.38,radius*.91);
  }
 }
}
function treeside(root,c,b){
 // One warning per sharp bend, with space between signs.
 const sharp=[];
 for(let d=25;d<c.length-20;d+=5)if(abs(c.at(d).bend)>.085)sharp.push(d);
 c.signs=new Set();
 for(const d of sharp.sort((a,b)=>abs(c.at(b).bend)-abs(c.at(a).bend)))
  if([...c.signs].every(s=>abs(s-d)>36))c.signs.add(d);
 for(let d=0;d<c.length;d+=5){
  const t=c.at(d);
  for(const side of [-1,1]){
   if(d<24||d>c.length-20)continue;
   const p=c.at(d,side*3.87),color=d>c.length-42?hot:teal;
   b.add('box',navy,p.x,p.y+.32,p.z,.066,.97,.066);
   b.add('box',color,p.x,p.y+.87,p.z,.105,.27,.105);
   if(side*t.bend<0&&c.signs.has(d)){
    const a=Math.atan2(t.dx,t.dz);
    b.add('box',navy,p.x,p.y+1.27,p.z,1.28,.59,.065,0,a);
    for(const off of [-.3,.18])for(const sign of [-1,1]){
     const x=off*cos(a)-.05*sin(a),z=-off*sin(a)-.05*cos(a);
     b.add('box',yellow,p.x+x,p.y+1.27+.084*sign,p.z+z,.39,.094,.07,0,a,side*sign*.64);
    }
   }
  }
 }
 for(const [d,label,col] of [[14,c.name.toUpperCase(),'#113254'],[c.id===2?343:c.id?207:98,'SUMMIT','#087777'],[c.length-40,'RANGE   40 M','#ba371c']]){
  const g=place(group(root),c,d);
  for(const s of [-1,1]){
   box(g,navy,s*4.15,1.9,0,.38,4.3,.38);
   for(let j=0;j<3;j++)box(g,j===1?white:hot,s*4.15,.55+j*.38,0,.41,.37,.41);
  }
  box(g,navy,0,4.12,0,8.96,1.04,.52);
  box(g,white,0,4.69,0,9.1,.16,.66);
  const board=banner(g,label,0,4.12,-.275,8.9,1.02,col,'white',true);
  if(d===c.length-40){
   root.rangeSign=board;
   root.finishSign=banner(g,'FINISH   40 M',0,4.12,-.275,8.9,1.02,'#00725e','white',true);
  }
 }
}
function penaltyArena(root,b){
 const track=Nordic.extra;
 groundMesh(root,160,10,(i,j)=>{
  const p=track.at(track.length*i/160,(j-5)*.8);
  return [p.x,0,p.z,j===0||j===10?0xff9c41:0xffffff];
 },trailMat,8);
 for(let d=0;d<52;d+=4){
  const p=track.at(d,4.36);
  b.add('box',navy,p.x,.35,p.z,.14,.84,.14);
  b.add('box',hot,p.x,.87,p.z,.18,.36,.18);
 }
 const arch=place(group(root),track,0);
 for(const s of [-1,1])box(arch,navy,s*4.05,1.93,0,.23,4.1,.23);
 box(arch,navy,0,4,0,8.5,1,.45);
 banner(arch,'PENALTY   /   52 M',0,4,-.25,8.45,.95,'#bd401e');
 for(let j=0;j<11;j++)b.add('box',j%2?white:navy,-44+8.28+(j-5)*.687,.02,0,.69,.02,.51);
 for(let i=0;i<19;i++){
  const rad=16.8+2*sin(i*5),x=-44+rad*cos(tau*i/19),z=rad*sin(tau*i/19),h=4.5+1.42*cos(i*4);
  if(x> -29)continue;
  b.add('box',0x644539,x,.42,z,.29,1.23,.29);
  for(let level=0;level<3;level++){
   const r=h*(.26-.056*level);
   b.add('pine',pine,x,h*(.43+.2*level),z,r,h*.53,r);
   b.add('pine',white,x,h*(.48+.2*level),z,r*.98,h*.51,r*.98);
  }
 }
 for(let i=0;i<3;i++){
  const s=i===0?5.6:3.3,x=-44+(i===1?-1:1)*i*.79,z=i===1?1:-.56;
  b.add('box',0x644539,x,.4,z,.28,1,.28);
  for(let j=0;j<3;j++){
   b.add('pine',pine,x,s*(.4+j*.21),z,s*(.29-.06*j),s*.54,s*(.29-.06*j));
   b.add('pine',white,x,s*(.46+j*.21),z,s*(.27-.06*j),s*.54,s*(.27-.06*j));
  }
 }
}
function venue(root,b){
 // The range is to the skier's right on the stadium straight.
 for(const side of [-1,1]){
  for(let i=0;i<8;i++){
   const z=-19+i*5;
   if(side<0&&abs(z)<6||z< -11)continue;
   b.add('box',navy,side*4.42,.35,z,.22,1.03,5);
   b.add('box',i%2?hot:teal,side*4.42,.79,z,.29,.24,4.96);
   b.add('box',white,side*4.42,.96,z,.32,.11,5);
   b.add('box',white,side*4.42,.36,z,.24,.12,3.6);
  }
  for(let i=0;i<6;i++){
   const z=5+i*3.6,x=side*4.9;
   b.add('box',steel,x,2,z,.066,4.4,.066);
   const color=[red,teal,navy,yellow,red,0x147bd1][i];
   for(let j=0;j<3;j++)b.add('box',j===1?white:color,x+side*.62,4.03-.26*j,z,1.25,.26,.04,0,.12*side);
  }
 }
 for(let row=0;row<4;row++)for(let j=0;j<29;j++){
  const x=6+row*.95,z=(j-14)*.83,y=row*.63;
  b.add('box',steel,x,y/2-.12,z,1,y+.32,.86);
  if(random()<.13)continue;
  const coat=[red,0x4f74cc,teal,yellow,0xd64588,navy][Math.floor(random()*6)];
  b.add('box',navy,x,y+.38,z,.37,.73,.32);
  b.add('box',coat,x,y+.99,z,.44,.8,.48);
  b.add('box',0xf4b394,x,y+1.52,z,.33,.35,.35);
  b.add('box',navy,x,y+1.68,z,.4,.19,.39);
  b.add('box',coat,x,y+1.84,z,.14,.14,.14);
  for(const s of [-1,1])b.add('box',coat,x-.12,y+1.22,z+s*.34,.15,.72,.16,s*(random()*1.95-.85),0,.32);
 }
 chalet(b,14,0,5);chalet(b,-13,0,14);chalet(b,13,0,-7);
 for(let i=0;i<13;i++)b.add('box',i%2?white:navy,(i%13-6)*.53,.014,-.24+Math.floor(i/13)*.5,.532,.02,.49);
 for(let i=0;i<13;i++)b.add('box',i%2?navy:white,(i-6)*.53,.014,.26,.532,.024,.49);
 const lane=group(root);lane.rotation.y=-PI/2;
 const targetMat=new T.MeshBasicMaterial({color:0xf9fdff});
 const ringGeo=new T.CylinderGeometry(1,1,.04,64);
 for(const s of [-1,1]){
  for(let j=0;j<13;j++){
   box(lane,j%2?0x128998:navy,s*6.55,.5,4+j*1.5,.15,1.2,1.52);
   box(lane,white,s*6.55,1.15,4+j*1.5,.27,.14,1.54);
  }
  box(lane,steel,s*5.26,2.3,20.5,.16,5.2,.2);
  box(lane,red,s*5.84,4.5,20.5,1.17,.55,.085);
  box(lane,white,s*5.84,4.5,20.44,.33,.52,.03);
 }
 for(let j=0;j<7;j++){
  box(lane,j%2?0x80482c:0x8d5137,0,j*.47,22.8,16,.49,.6);
 }
 box(lane,white,0,3.14,22.8,16.3,.26,.9);
 box(lane,navy,0,1.63,20.36,8.5,2.54,.5);
 box(lane,new T.MeshBasicMaterial({color:0xdce9f1}),0,1.74,20.04,8.26,1.68,.18);
 box(lane,ice,0,2.86,20.26,8.6,.14,.74);
 banner(lane,'SNOWWORLD    /    BIATHLON',0,2.57,19.9,4.9,.345,'#10284a');
 for(let i=0;i<5;i++){
  const x=(2-i)*Nordic.spacing;
  const disk=(color,r,z)=>{
   const o=at(new T.Mesh(ringGeo,mat(color)),lane,x,1.63,z);o.scale.set(r,1,r);o.rotation.x=PI/2;return o;
  };
  disk(steel,.545,19.91);disk(0x091522,Nordic.radius,19.87);
  const cover=disk(targetMat,Nordic.radius,19.8);root.targets.push(cover);
  banner(lane,'0'+(i+1),x,.643,20.085,.52,.34,'#10284a','#eeffff');
 }
}
const worlds=new Map();
function showRoute(c,skating=false){
 if(!worlds.has(c)){
  seed=882+c.id;const root=group(scene),b=batch(root);
  root.targets=[];landscape(root,c,b,skating);
  if(!skating){treeside(root,c,b);venue(root,b)}
  b.finish();
  root.annex=group(root);root.annex.visible=false;
  const loopBatch=batch(root.annex);penaltyArena(root.annex,loopBatch);loopBatch.finish();
  worlds.set(c,root);
 }
 for(const [course,root] of worlds)root.visible=c===course;
}
function resize(){
 renderer.setPixelRatio(min(1.7,devicePixelRatio));
 renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;
}
addEventListener('resize',resize);resize();
