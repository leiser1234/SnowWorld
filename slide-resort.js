'use strict';
// SnowWorld Racing shared scenery, helpers and skyline adapted for Glacier Pass.
const {PI,sin,cos,abs,min,max,sqrt}=Math,tau=2*PI,clamp=Slide.clamp;
'use strict';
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
scene.fog=new T.FogExp2(0xcadfee,.0044);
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
skyline();peaks.scale.y=.64;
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
 const mesh=at(new T.Mesh(g,m),parent,x,y,z);mesh.rotation.y=PI;return mesh;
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
 }
}
