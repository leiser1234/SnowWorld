'use strict';
// Shared SnowWorld sky, skyline, trees and chalets from Biathlon, then the Alpine Oval.
const {PI,sin,cos,abs,min,max,sqrt}=Math,tau=2*PI,clamp=Speed.clamp;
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
const landMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});

// ---- Alpine Oval ----
const course=Speed.course,HALF=4.3;
// Ice sheet. One tile covers the full width and eight metres of the lap.
function iceTexture(){
 const c=document.createElement('canvas');c.width=c.height=1024;
 const g=c.getContext('2d');
 g.fillStyle='#a5d6e8';g.fillRect(0,0,1024,1024);
 let n=878;const rnd=()=>((n=n*16807%2147483647)/2147483647);
 for(let i=0;i<70;i++){
  // Soft clouds repeat cleanly at the top and bottom of the tile.
  const x=rnd()*1024,y=rnd()*1024,r=60+rnd()*150,tone=i%2?'190,230,243':'132,194,218';
  for(const o of [-1024,0,1024]){
   const wash=g.createRadialGradient(x,y+o,0,x,y+o,r);
   wash.addColorStop(0,'rgba('+tone+',.26)');wash.addColorStop(1,'rgba('+tone+',0)');
   g.fillStyle=wash;g.fillRect(x-r,y+o-r,r*2,r*2);
  }
 }
 // Blade marks run with the skaters and bow slightly outwards on each push.
 for(let i=0;i<520;i++){
  const x=60+rnd()*904,y=rnd()*1024,l=110+rnd()*330,s=(rnd()-.5)*76;
  g.strokeStyle=i%4?'rgba(250,255,255,'+(.10+rnd()*.2)+')':'rgba(38,112,150,.12)';
  g.lineWidth=.6+rnd()*1.1;
  for(const o of [-1024,0,1024]){g.beginPath();g.moveTo(x,y+o);g.quadraticCurveTo(x+s*.15,y+o+l*.6,x+s,y+o+l);g.stroke()}
 }
 const px=m=>(m+HALF)/(HALF*2)*1024;
 // Painted lines: inner and outer edge, plus a dashed middle.
 for(const [m,col,w,from,to] of [[-3.72,'#1c79b9',13,0,1024],[3.72,'#1c79b9',13,0,1024],[0,'#e8563b',9,0,512]]){
  g.fillStyle=col;g.globalAlpha=.8;g.fillRect(px(m)-w/2,from,w,to-from);
 }
 g.globalAlpha=1;
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;
}
const iceMat=new T.MeshPhongMaterial({map:iceTexture(),specular:0x4b6b7c,shininess:38,side:T.DoubleSide});
const inside=(x,z)=>{
 // The oval is two straights 56 m apart, so a capsule test is close enough here.
 const cx=course.samples[800].x/2,end=course.length/4-28*PI/2+2;
 const u=x-cx,v=max(0,abs(z)-end);return u*u+v*v<cx*cx;
};
function ground(root,b){
 const X=-98,Z=-150,W=254,H=302,near=new Float32Array(W*H).fill(1e8);
 for(const s of course.samples){
  const x=s.x-X,z=s.z-Z;
  for(let i=max(0,Math.floor(x)-34);i<min(W,x+34);i++)for(let j=max(0,Math.floor(z)-34);j<min(H,z+34);j++){
   const k=j*W+i,dist=(i-x)**2+(j-z)**2;if(dist<near[k])near[k]=dist;
  }
 }
 const stand=(x,z)=>x<0&&x>-17&&abs(z)<27;
 function field(x,z){
  const r=min(60,sqrt(near[clamp(Math.round(z-Z),0,H-1)*W+clamp(Math.round(x-X),0,W-1)])),mid=inside(x,z);
  const wave=1.2*sin(x*.13+z*.05)+1.1*cos(z*.11+x*.04);
  let y=-.2+Speed.ease((r-4.6)/2.6)*.42;
  if(mid)y+=Speed.ease((r-7)/12)*(.5+.24*wave);
  else{
   const out=x<0?-x:x>56?x-56:0,far=max(out,abs(z)-84,r);
   y+=Speed.ease((r-8)/16)*(1.7+.7*wave)+Speed.ease((far-26)/60)*15;
  }
  if(stand(x,z))y=min(y,-.12);
  return [y,r,mid];
 }
 groundMesh(root,H-1,W-1,(i,j)=>{
  const x=j+X,z=i+Z,[y,r]=field(x,z);return [x,y,z,r<6?0xd8ebf6:r<9?white:0xe5f2ff];
 },landMat);
 // The ice itself, slightly proud of the ground so nothing can cover it.
 groundMesh(root,course.length,12,(i,j)=>{
  const p=course.at(i,(j/12*2-1)*HALF);return [p.x,0,p.z,0xffffff];
 },iceMat,course.length/8);
 // Rounded snow edges. They look soft because they are soft.
 for(const s of [-1,1])groundMesh(root,course.length,6,(i,j)=>{
  const u=j/6,p=course.at(i,s*(HALF-.12+u*1.75));
  return [p.x,-.05+.36*sin(PI*u)**.8+.05*sin(i*tau*45/course.length+u*5)*sin(PI*u),p.z,u<.2?0xcfe5f3:0xf7fcff];
 },landMat);

 for(let x=-94;x<152;x+=4.7)for(let z=-146;z<148;z+=4.7){
  const u=x+random()*3.8,v=z+random()*3.8,[y,r,mid]=field(u,v),pick=random(),tint=random(),size=random();
  if(r<(mid?12:8.6)||u<1&&u>-24&&abs(v)<30)continue;
  if(mid?pick>.13:pick<.24)continue;
  if(!mid&&r>13&&r<24&&pick>.965){chalet(b,u,y-.3,v);continue}
  if(pick>.9){b.add('rock',0x8199af,u,y-.2,v,2.3,1.7,1.8);b.add('rock',white,u,y+.6,v,2.2,1.3,1.72);continue}
  const h=mid?2.6+size*2.4:(4+size*8)*min(1,r/14);
  b.add('box',0x674036,u,y+h*.12,v,h*.045,h*.55,h*.045);
  for(let level=0;level<4;level++){
   const radius=h*(.224-.036*level),m=y+h*(.325+level*.17);
   b.add('pine',tint<.5?pine:cedar,u,m,v,radius,h*.41,radius);
   b.add('pine',white,u,m+h*.056,v,radius*.91,h*.38,radius*.91);
  }
 }
}
function arch(root,d,label,color){
 const g=place(group(root),course,d);
 for(const s of [-1,1]){
  box(g,navy,s*5,1.95,0,.38,4.4,.38);
  for(let j=0;j<3;j++)box(g,j===1?white:hot,s*5,.55+j*.38,0,.41,.37,.41);
 }
 box(g,navy,0,4.22,0,10.6,1.04,.52);box(g,white,0,4.79,0,10.74,.16,.66);
 const make=(text,bg)=>banner(g,text,0,4.22,-.275,10.5,1.02,bg,'white',true);
 return {sign:make(label,color),make};
}
function trackside(root,b){
 for(let d=0;d<course.length;d+=5){
  const home=d<27||d>course.length-27,t=course.at(d),bending=t.bend>.02;
  for(const s of [-1,1]){
   if(home)continue;
   const p=course.at(d,s*4.95),color=d>course.length-44?hot:teal;
   b.add('box',navy,p.x,.5,p.z,.066,1,.066);b.add('box',color,p.x,1.02,p.z,.105,.27,.105);
  }
  if(bending&&d%20===0){
   // Bend markers on the outside, the same yellow chevrons as Biathlon.
   const p=course.at(d,5.5),a=Math.atan2(t.dx,t.dz);
   b.add('box',navy,p.x,1.5,p.z,1.28,.59,.065,0,a);b.add('box',navy,p.x,.7,p.z,.08,1.2,.08);
   for(const off of [-.3,.18])for(const sign of [-1,1]){
    const x=off*cos(a)-.05*sin(a),z=-off*sin(a)-.05*cos(a);
    b.add('box',yellow,p.x+x,1.5+.084*sign,p.z+z,.39,.094,.07,0,a,sign*.64);
   }
  }
 }
 arch(root,14,'ALPINE OVAL','#113254');
 arch(root,course.length/2,'BACK STRAIGHT','#087777');
 const line=arch(root,course.length-40,'LAP LINE   40 M','#ba371c');
 root.lapSign=line.sign;root.finishSign=line.make('FINISH   40 M','#00725e');root.finishSign.visible=false;
}
function stadium(root,b){
 // Boards along the home straight, the grandstand outside and flags on both sides.
 for(const s of [-1,1])for(let i=0;i<10;i++){
  const p=course.at(-22.5+i*5,s*4.85);
  b.add('box',navy,p.x,.42,p.z,.22,.94,5);b.add('box',i%2?hot:teal,p.x,.8,p.z,.29,.24,4.96);
  b.add('box',white,p.x,.97,p.z,.32,.11,5);b.add('box',white,p.x,.4,p.z,.24,.12,3.6);
 }
 for(const s of [-1,1])for(let i=0;i<6;i++){
  const p=course.at(-14+i*7,s*5.35),color=[red,teal,navy,yellow,red,0x147bd1][i];
  b.add('box',steel,p.x,2.1,p.z,.066,4.5,.066);
  for(let j=0;j<3;j++)b.add('box',j===1?white:color,p.x-s*.62,4.1-.26*j,p.z,1.25,.26,.04,0,-.12*s);
 }
 for(let row=0;row<5;row++)for(let j=0;j<46;j++){
  const x=-6.7-row*.95,z=(j-22.5)*.83,y=row*.63;
  b.add('box',steel,x,y/2-.12,z,1,y+.32,.86);
  if(random()<.13)continue;
  const coat=[red,0x4f74cc,teal,yellow,0xd64588,navy][Math.floor(random()*6)];
  b.add('box',navy,x,y+.38,z,.37,.73,.32);b.add('box',coat,x,y+.99,z,.44,.8,.48);
  b.add('box',0xf4b394,x,y+1.52,z,.33,.35,.35);b.add('box',navy,x,y+1.68,z,.4,.19,.39);
  b.add('box',coat,x,y+1.84,z,.14,.14,.14);
  for(const s of [-1,1])b.add('box',coat,x+.12,y+1.22,z+s*.34,.15,.72,.16,s*(random()*1.95-.85),0,-.32);
 }
 chalet(b,-17,-.2,-13);chalet(b,-18,-.2,12);
 chalet(b,27,.1,-6);
 b.add('box',0x6a4233,27,.35,-15,6,.5,7);
 // Checkered lap line across the full width of the ice.
 for(let row=0;row<2;row++)for(let i=0;i<16;i++){
  b.add('box',(i+row)%2?white:navy,(i-7.5)*.5375,.006,-.25+row*.5,.5375,.012,.5);
 }
}
let ovalRoot;
{
 seed=917;ovalRoot=group(scene);const b=batch(ovalRoot);
 ground(ovalRoot,b);trackside(ovalRoot,b);stadium(ovalRoot,b);b.finish();
}
function resize(){
 renderer.setPixelRatio(min(1.7,devicePixelRatio));
 renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;
}
addEventListener('resize',resize);resize();
