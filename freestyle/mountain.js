'use strict';
const M=Moguls,T=THREE,{sin,cos,PI,abs,min,max,atan2,exp,sqrt}=Math,V=T.Vector3;
const $=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({canvas:$('slope'),antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
const scene=new T.Scene(),cam=new T.PerspectiveCamera(59,1,.06,1750);
scene.fog=new T.Fog(0xc2e2fc,85,820);
scene.add(new T.HemisphereLight(0xe0f5ff,0xa1c0ec,1.68));
const sun=new T.DirectionalLight(0xfff2df,1.85);
sun.position.set(70,82,-30);scene.add(sun);
let seed=492;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const red=0xf43238,blue=0x0874f2,yellow=0xffc533,white=0xf9fdff,dark=0x0c1e39;
function add(o,p,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const group=(...a)=>add(new T.Group(),...a);
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,20,14),cylinder=new T.CylinderGeometry(1,1,1,12);
const materials=new Map();
function material(c){
  if(c.isMaterial)return c;
  if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.68}));
  return materials.get(c);
}
function item(geo,p,c,x,y,z,w,h,d){
  const mesh=add(new T.Mesh(geo,material(c)),p,x,y,z);mesh.scale.set(w,h,d);return mesh;
}
const box=(...a)=>item(cube,...a),ball=(...a)=>item(sphere,...a),tube=(...a)=>item(cylinder,...a);
function label(text,bg,fg){
  const e=document.createElement('canvas');e.width=512;e.height=128;
  const g=e.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,128);
  g.fillStyle=fg;g.textAlign='center';g.font='italic 900 78px Arial';g.fillText(text,256,91,482);
  const map=new T.CanvasTexture(e);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshBasicMaterial({map,side:T.DoubleSide});
}
const sky=add(new T.Mesh(new T.SphereGeometry(1300,48,36),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;
  void main(){vec3 d=normalize(dir);
    vec3 c=mix(vec3(.77,.91,1.),vec3(.082,.425,.837),smoothstep(-.12,.48,d.y));
    c=mix(c,vec3(.045,.224,.587),smoothstep(.4,1.,d.y));
    float s=dot(d,normalize(vec3(.71,.55,-1.)));
    c+=vec3(1.,.85,.61)*.42*pow(max(0.,s),17.);
    gl_FragColor=vec4(c,1.);
  }`
})),scene);
const ground=(x,d)=>M.snow(d,x<0?x+4.25:x-4.25);
const zOf=d=>-d*M.cs;
const world=group(scene);
const geoList=new Map(),helper=new T.Object3D();
function staticPart(geo,color,x,y,z,a,b,c,rx=0,ry=0,rz=0){
  if(!geoList.has(geo))geoList.set(geo,[]);
  helper.position.set(x,y,z);helper.scale.set(a,b,c);helper.rotation.set(rx,ry,rz);helper.updateMatrix();
  geoList.get(geo).push([helper.matrix.clone(),color]);
}
const block=(...a)=>staticPart(cube,...a);
function batch(){
  for(const [geo,rows] of geoList){
    const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial({flatShading:true}),rows.length);
    rows.forEach(([v,c],i)=>{m.setMatrixAt(i,v);m.setColorAt(i,new T.Color(c))});
    world.add(m);
  }
  geoList.clear();
}
function grid(nx,ny,fn,flat=false){
  const pts=[],cols=[],idx=[],c=new T.Color();
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const [x,y,z,tint]=fn(i/nx,j/ny,i,j);
    pts.push(x,y,z);c.set(tint);cols.push(c.r,c.g,c.b);
    if(i&&j){const k=j*(nx+1)+i;idx.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({flatShading:flat,vertexColors:true,side:T.DoubleSide}));
  world.add(mesh);return mesh;
}
function range(layer){
  const radius=layer?410:278,n=layer?18:13;
  const crest=Array.from({length:n},(_,i)=>[i*2*PI/n+rand()*.22,rand()*112+(layer?24:-39),1+rand()*.65]);
  grid(408,26,(u,v,i,j)=>{
    const a=(i===408?0:u)*2*PI,r=radius+v*171;
    const noise=sin(a*21+v*2)*9+sin(a*57+v*5)*6+sin(a*124+v*13)*3;
    let h=-79;
    for(const [q,k,m] of crest){
      const d=abs(Math.atan2(sin(a-q),cos(a-q)));
      h=max(h,k-d*m*295);
    }
    const t=v,ridge=sin(a*38+v*3);
    const y=-164+t*(150+h+noise)+rand()*5;
    const d=r+ridge*17+sin(a*81+v*4)*7+rand()*4;
    const rock=sin(a*39+v*6.4)+.6*sin(a*83+v*11)+rand()*.65;
    const color=rock>1.07&&v<.96&&v>.28?0x355277:rock>.8&&v<.91?0x7899bd:0xf2faff;
    return [sin(a)*d,y,-cos(a)*d-119,color];
  },true);
}
range(1);range(0);
function sideHeight(x,d){
  const k=abs(x)-9;
  return M.base(d)+max(0,k)*(.14+.086*sin(d*.07+x*.022))+.7*sin(x*.4+d*.079)*M.smooth(k/6);
}
// Identical terrain samples are used by both the renderer and the skier.
grid(108,1550,(u,v)=>{
  const x=(u-.5)*18,d=-10+v*310,y=ground(x,d),dx=abs(x);
  let c=dx<.18?0x6295c1:dx>8.41&&dx<8.88?(x<0?0xf38292:0x3c97f0):0xeaf6ff;
  for(const lip of M.lips){
    if(d<lip-4.7&&d>lip-9)c=(Math.floor((d-lip)*4)%4===0)?0x99c5ed:0xdbefff;
    if(abs(d-lip)<.31||abs(d-lip+5)<.21)c=x<0?0xff5d55:0x1873dc;
    if(abs(d-lip-21)<.28)c=0x74b2e5;
  }
  if(d>249.1&&d<250.2)c=(Math.floor(x*2)+Math.floor(d*2))%2?white:dark;
  return [x,y,zOf(d),c];
});
grid(42,18,(u,v)=>[(u-.5)*422,M.base(300)-.28+v*12,zOf(299+v*161),0xe5f3ff]);
for(const s of [-1,1])grid(40,212,(u,v)=>{
  const x=s*(9+u**1.7*151),d=-10+v*331;
  return [x,u===0?ground(x,d):sideHeight(x,d),zOf(d),0xe0effd];
});
const cone=new T.ConeGeometry(1,1,8);
function fir(x,d,h){
  const z=zOf(d),y=sideHeight(x,d);
  block(0x3d4351,x,y+.22*h,z,.056*h,.56*h,.05*h);
  for(let i=0;i<4;i++){
    const w=(.213-i*.037)*h,b=y+(.34+.16*i)*h;
    staticPart(cone,0x164056,x,b,z,w,h*.466,w,0,i,0);
    staticPart(cone,0xf2fcff,x,b+h*.071,z,w*.96,h*.401,w*.96,0,i+.29,0);
  }
}
for(const s of [-1,1])for(let k=0;k<750;k++){
  const d=rand()*311-8,x=s*(15+rand()**1.42*105);
  if((d>215||d<28)&&abs(x)<28)continue;
  fir(x,d,5+rand()**2*13);
}
const flagM=[label('SNOW WORLD','#ed3546','#ffffff'),label('SNOW WORLD','#1264cf','#ffffff')];
for(const s of [-1,1]){
  for(let j=0;j<49;j++){
    const d=j*5.3,y=M.base(d),z=zOf(d),x=s*9.35;
    // Safety net with visible posts, top tape and woven horizontal lines.
    block(0xd33836,x,y+.46,z,.066,2.1,.07);
    for(let k=0;k<6;k++)block(0xf3563d,x,y+1.38-k*.233-1.16,z-2.38,.04,k===0?.096:.031,5.34,-M.slope);
    if(j%3===1){
      const side=s<0?0:1;
      const f=box(world,flagM[side],s*9.47,y+3.1,z,3.55,.69,.054);
      f.rotation.z=-s*1.49;
      block(dark,s*9.92,y+2.05,z,.07,5.84,.07);
    }
  }
  for(const lip of M.lips)for(const dx of [-3.58,3.58]){
    const x=s*4.25+dx,y=M.base(lip)+1.7;
    block(s<0?red:blue,x,y+.66,zOf(lip),.17,2.35,.17);
    block(white,x,y+1.31,zOf(lip),.18,.23,.18);
  }
  for(let j=0;j<8;j++){
    const x=s*(12+j*1.1),y=M.base(249)+j*.65;
    block(dark,x,y-2,zOf(243),1.2,5,27);
    for(let i=0;i<29;i++){
      const z=zOf(228+i*.98);
      const co=[0xe52b43,0x174991,yellow,0x277a91,0xf2f8ff][Math.floor(rand()*5)];
      block(co,x,y+1.08,z,.58,1.16,.56);block(dark,x,y+1.83,z,.42,.44,.43);
    }
  }
  for(let k=0;k<12;k++){
    const d=260+rand()*32,x=s*(20+rand()*42),y=sideHeight(x,d),z=zOf(d),h=5+rand()*6;
    block(0x775144,x,y+h*.38,z,10,h*1.24,8);
    for(let a of [-1,1])block(white,x+a*2.9,y+h+.99,z,6.8,.64,9.6,0,0,-a*.41);
    for(let l=-2;l<=2;l++)block(0xffcf70,x+l*1.74,y+h-1.83,z+4.04,1.02,1.45,.13);
  }
  block(dark,s*8.83,M.base(250)+3.45,zOf(250),.92,7.6,1.06);
}
box(world,label('F I N I S H','#072248','#ffffff'),0,M.base(250)+7,zOf(250),18.66,2.05,.9);
box(world,label('SUMMIT PARK','#072248','#ffffff'),0,M.base(250)+7,zOf(250)-.46,18.63,2,.04).rotation.y=PI;
for(let j=0;j<15;j++){
  const d=5+16*j;
  const x=(j%2?-.015:.015);
  block(0x477ea3,x,M.base(d)+.22,zOf(d),.075,1.42,.074);
  block(yellow,x,M.base(d)+.82,zOf(d),.18,.29,.15);
}
// A lift above the pines and the finish village.
for(const d of [72,227]){
  const h=M.base(d)+25;
  block(0x394f72,0,h,zOf(d),144,.075,.075,0,0,.12);
  for(let i=-4;i<=4;i++){
    const x=i*16+4,y=h+.121*x;
    block(dark,x,y-1.2,zOf(d),.13,2.5,.12);
    block(0xe53132,x,y-3.18,zOf(d),2.87,2.43,2.25);
    block(dark,x,y-2.9,zOf(d),2.92,1.14,2.32);
    block(white,x,y-1.95,zOf(d),3,.29,2.4);
  }
}
// Down-course direction chevrons sit in the troughs next to each turn.
for(const s of [-1,1])for(const bend of M.bends){
  const x=s*4.25+bend.dir*1.96,d=bend.d,y=ground(x,d)+.093;
  for(const sign of [-1,1]){
    const a=-bend.dir*sign;
    block(s<0?0xf34445:0x115bc5,x,y+sign*.087,zOf(d)+sign*.177,.17,.04,.62,-M.slope,a*.83,0);
  }
}
batch();
