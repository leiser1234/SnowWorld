'use strict';
const T=THREE,V=T.Vector3,$=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({canvas:$('snow'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.1,1650);
const skyLight=new T.HemisphereLight(0xb8e0ff,0x8ba4cc,1.67),sun=new T.DirectionalLight(0xfff1dd,2.03);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:156});
sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.028;sun.shadow.bias=-.0002;
scene.add(skyLight,sun,sun.target);
scene.fog=new T.FogExp2(0xc0def7,.00255);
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
skyline();peaks.scale.y=.84;
const resort=group(scene),tiles=[],owned=[],lights=new T.MeshBasicMaterial({color:0xfff2be});
function banner(parent,text,x,y,z,w,h,bg='#10284a',ink='white',detail=false){
 const canvas=document.createElement('canvas');canvas.width=w<1?222:1024;canvas.height=160;
 const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,1024,160);
 ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font='italic 1000 96px Arial';ctx.fillText(text,canvas.width*.5,88,detail?730:canvas.width-24);
 if(detail)for(const s of [0,1])for(let i=0;i<3;i++)for(let j=0;j<4;j++)if((i+j)%2===0)ctx.fillRect(s*904+i*40,j*40,40,40);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
 const g=new T.PlaneGeometry(w,h);owned.push(m,tex,g);
 const mesh=at(new T.Mesh(g,m),parent,x,y,z);mesh.rotation.y=PI;return mesh;
}
// Clip only close scenery in the chase view. Trees remain passable.
const forestPlane=new T.Plane(),forestMaterials=new Map();
renderer.localClippingEnabled=true;
function forestMat(color){
 if(!forestMaterials.has(color)){
  const m=mat(color).clone();m.clippingPlanes=[forestPlane];forestMaterials.set(color,m);
 }
 return forestMaterials.get(color);
}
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
    const o=at(new T.InstancedMesh(shapes[kind],forestMat(c),parts.length),parent);
    parts.forEach(({matrix,color},i)=>{o.setMatrixAt(i,matrix);if(color)o.setColorAt(i,color)});
    o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();owned.push(o);
   }
  }
 };
}
const snowSurface=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});

// Snow is shaded in world space so the fine grooming follows the skis past
// tile boundaries. Cyan marks the express line, amber the forest diversions.
snowSurface.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 snowPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsnowPos=position;');
 shader.fragmentShader='varying vec3 snowPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 p=snowPos.xz;
 float farD=distance(snowPos,cameraPosition);
 float grain=fract(sin(dot(floor(p*19.),vec2(37.41,29.14)))*832.31);
 float ribs=sin(p.x*43.+.4*sin(p.y*.55));
 ${hill.falcon?`
 // Refracted light collects in bright veins along the ice.
 float cold=smoothstep(1610.,1740.,p.y)*(1.-smoothstep(2283.,2316.,p.y));
 if(cold>0. && diffuseColor.r<.32){
  vec2 q=p*vec2(.57,.31);
  q+=.54*sin(q.yx*1.13+sin(q*.72));
  float beam=.5+.5*cos(q.x*.57+q.y*.46+sin(q.y*.36));
  float line=abs(sin(q.x*1.09+sin(q.y))+sin(q.y*1.21-.44*q.x));
  float glint=(1.-smoothstep(.0,.083,line))*(1.-smoothstep(25.,86.,farD));
  diffuseColor.rgb+=vec3(.18,.43,.49)*cold*(beam*beam*.24+glint*.46);
  ribs=0.;
 }`:''}
 diffuseColor.rgb*=1.+(.021*ribs+.066*(grain-.5))*(1.-smoothstep(5.,29.,farD));
 diffuseColor.rgb+=.017*sin(p.x*1.47+p.y*.04+1.34*cos(p.x*.3+p.y*.34))*(1.-smoothstep(17.,113.,farD));`);
};
const amber=0xff792f,blue=0x1478bb,ice=0x5bbed9;
function pine(b,x,z,h){
 const y=hill.height(x,z);
 b.add('tube',0x273c52,x,y+h*.16,z,h*.032,h*.66,h*.032);
 for(let k=0;k<3;k++){
  const w=(.235-k*.055)*h,H=(.47-k*.03)*h,Y=y+(.33+k*.222)*h;
  b.add('pine',0x0d4855,x,Y,z,w,H,w);
  b.add('pine',0xecf8ff,x,Y+h*.069,z,w*.88,H*.79,w*.88);
 }
}
function stitch(b,x,z,x2,z2,w,color,lift=.13){
 const y=hill.height(x,z),y2=hill.height(x2,z2),run=hypot(x2-x,z2-z);
 b.add('box',color,(x+x2)*.5,(y+y2)*.5+lift,(z+z2)*.5,w,.052,hypot(run,y2-y)+.035,atan2(y-y2,run),atan2(x2-x,z2-z));
}
function marker(b,x,z,color,h=2.2){
 const y=hill.height(x,z);
 b.add('tube',navy,x,y+h*.42,z,.061,h*1.25,.061);
 b.add('box',color,x,y+h*.82,z,.225,h*.42,.225);
 b.add('box',white,x,y+h*.874,z,.231,h*.077,.231);
}
const rockFace=snowSurface.clone();rockFace.flatShading=true;
// Use the same trail boundaries for paint, architecture and pole clearance.
function inTown(z){
 return hill.falcon&&z>hill.village.z+8&&z<hill.village.z+455;
}
function townLanes(z){
 const u=z-hill.village.z;
 return [[0,10],[hill.bypass(z),10],[-56+17*sin(.017*u),4],[60+17*cos(.018*u),4]];
}
function inGlade(x,z,pad=0){
 return hill.falcon&&hill.homeLanes(z).some(([cx,w])=>abs(x-cx)<w+pad);
}
function unmarked(z){
 return hill.falcon&&(z>=hill.shelf.z-530&&z<=hill.shelf.z+550||
  z>=hill.home.z-36||!!hill.pass(z));
}
function poleClear(x,z,main){
 const fork=hill.bypass(z);
 if(inTown(z)||inGlade(x,z,1.8))return false;
 if(main)return abs(fork)<4||abs(x-hill.center(z)-fork)>11;
 return abs(x-hill.piste(z))>21;
}
function tileAt(begin,end){
 const tile=group(resort),b=batch(tile);
 tiles.push({tile,begin,end});
 const section=hill.jumps.find(j=>j.z<end+310&&j.z>begin-420);
 const step=hill.falcon&&end>hill.shelf.z&&begin<hill.shelf.z+560?1:section?1.65:3.1,rows=Math.ceil((end-begin)/step);
 const cols=142,g=new T.PlaneGeometry(1,1,cols,rows),pos=g.attributes.position;
 const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3);
 for(let i=0;i<=rows;i++){
  const z=mix(begin,end,i/rows),mid=hill.center(z),fork=hill.bypass(z),lake=(z-hill.lake.z)/hill.s;
  const bed=hill.river?.(z),lanes=inTown(z)?townLanes(z):null;
  const glades=hill.falcon?hill.homeLanes(z):[];
  const pass=hill.pass?.(z),bare=unmarked(z);
  const approach=hill.falcon&&z<hill.shelf.z+24&&z>hill.shelf.z-530;
  for(let q=0;q<=cols;q++){
   const j=q-cols/2,x=j*2.65+Math.sign(j)*max(0,abs(j)-53)**2*1.37;
   const n=i*(cols+1)+q,off=abs(x-mid),d=abs(x-mid*.42);
   const side=abs(x-mid-fork);
   const rough=smooth((off-hill.half+40)/72);
   const hue=.024*sin(x*.28+sin(z*.1))+.035*cos(x*.08-z*.08);
   const edge=bare?0:bell(d-20,1.27)*.49;
   const groom=pass?0:1-smooth((d-(approach?7:18))/(approach?3:6));
   const shade=rough*(.21+.13*sin(x*.17+z*.045))+hue*(1-.74*groom);
   let R=.82+groom*.064-shade-edge,G=.925-shade-edge*.35,B=1-shade*.55;
   if(pass){
    const wall=abs(x-pass.x)-pass.width;
    const tone=.04*sin(z*.46+x*.55)+.055*cos(z*.08-x*.2)+.035*cos(z*.18+x*.71);
    const rock=smooth(wall/24)*(1-smooth((wall-32)/37))*pass.approach*(1-pass.open);
    R-=rock*(.61+tone);G-=rock*(.49+tone);B-=rock*.30;
    const wet=smooth((pass.u+268)/125)*(1-smooth((pass.u-443)/43))*(1-smooth(wall/4));
    const frost=.19*bell(wall+1,1.6);
    R=mix(R,.064+tone*.45+frost,wet);G=mix(G,.49+tone+frost,wet);B=mix(B,.79+tone,wet);
   }
   const ridge=hill.rangeHeight?.(x,z)||0;
   if(ridge>1){
    const cap=smooth((ridge+13*cos(x*.087)-45)/42);
    const stone=smooth(ridge/28)*(.75+.19*cos(x*.17+z*.048))*(1-.72*cap);
    R=mix(.83,.14,stone);G=mix(.935,.36,stone);B=mix(1,.59,stone);
   }
   if(lanes){
    let gap=200;
    for(const [cx,w] of lanes)gap=min(gap,abs(x-cx)-w);
    const packed=1-smooth((gap+1)/3),rim=bell(gap-1,1.15);
    R=.81-hue-.135*packed+.09*rim;G=.91-hue-.064*packed+.055*rim;B=1-.018*packed;
   }
   if(glades.length){
    let gap=200;
    for(const [cx,w] of glades)gap=min(gap,abs(x-cx)-w);
    const path=(1-smooth((gap+1)/2.25))*smooth((d-14)/8);
    const rim=bell(gap-1,1.1)*smooth((d-21)/4);
    R=mix(R,.63+.4*hue,path)+.09*rim;G=mix(G,.84+.2*hue,path)+.06*rim;B=mix(B,.995,path);
   }
   if(bed){
    const gap=abs(x-bed.x)-bed.radius;
    const iceTone=.032*sin(x*.86+z*.11)+.043*cos(z*.29+x*.59)+.07*cos(x*.52+sin(z*.13));
    const wet=bed.depth*(1-smooth((gap+2)/2.3));
    const frost=bell(gap+1.3,1.7);
    R=mix(R,.075+iceTone+.31*frost,wet);G=mix(G,.47+iceTone+.25*frost,wet);B=mix(B,.72+iceTone+.14*frost,wet);
   }
   if(abs(fork)>2&&!lanes){
    const lane=bell(side-10,1.78)*smooth(abs(fork)/25)*.85;
    R+=.12*lane;G-=.46*lane;B-=.87*lane;
   }
   let y=hill.height(x,z);
   if(lake>90&&lake<210){
    const radial=hypot(x/75,(lake-151)/56);
    const water=onLake(hill,x,z);
    const fleck=.018*sin(z*1.6+x*.32)+.023*cos(z*.37+x*.14)+.22*radial**4;
    R=mix(R,.035+fleck,water);G=mix(G,.41+fleck,water);B=mix(B,.68+fleck,water);
   }
   if(off>hill.half+15)y+=smooth((off-hill.half-15)/88)*(19*sin(x*.058+z*.03)+9*sin(x*.113+z*.11)+4*random());
   pos.setXYZ(n,x,y,z);colors.setXYZ(n,R,G,B);
  }
 }
 g.setAttribute('color',colors);g.computeVertexNormals();
 const surface=section===hill.range&&hill.falcon&&end>section.z+46&&begin<section.z+491?rockFace:snowSurface;
 at(new T.Mesh(g,surface),tile).receiveShadow=true;
 for(const side of [-1,1]){
  for(let z=begin+4;z<end;z+=6+random()*5){
   const mid=hill.center(z),x=mid+side*(hill.half+6+random()*11);
   if(hill.falcon&&z>hill.range.z+43&&z<hill.range.z+485)continue;
   pine(b,x,z,7+random()*11);
   if(random()<.5)pine(b,x+side*13,z,11+random()*12);
  }
  // Faceted seracs, exposed rock bands and snow caps outside the skiable bowl.
  for(let z=begin;z<end;z+=17+random()*19){
   const x=hill.center(z)+side*(hill.half+54+random()*67);
   const y=hill.height(x,z)-9,high=26+random()*64+24*cos(z*.011+side);
   const w=15+random()*25,rz=-side*random()*.45;
   b.add('rock',random()>.5?0x396491:0x76c5e4,x,y,z,w,high,w*1.15,.16,.3,rz);
   b.add('rock',white,x+side*high*.35*abs(rz),y+high*.43,z,w*.86,high*.64,w,.16,.3,rz);
  }
  if(hill.falcon){
   // Scatter the same two-tone glacial rock as the surrounding faces.
   // Keep the centre saddle and the low right-hand pass clear.
   const ridge=hill.range.z;
   for(let z=max(begin,ridge+58);z<min(end,ridge+475);z+=9+random()*8){
    for(let x=38+random()*20;x<212;x+=17+random()*15){
     const X=x*side;
     if(X< -52&&X> -119)continue;
     const level=hill.rangeHeight(X,z);
     if(level<8)continue;
     const y=hill.height(X,z),size=4+random()*min(17,level*.19);
     const offset=.15+random()*.6;
     b.add('rock',random()<.54?0x396491:0x76c5e4,X,y-size*.34,z,size*.87,size,size*.99,.14,offset,.18*side);
     b.add('rock',white,X,y+size*.14,z,size*.76,size*.67,size*.89,.14,offset,.18*side);
    }
   }
   for(let z=begin;z<end;z+=4.8){
    const glade=hill.gladeDensity(z),density=max(hill.woodsDensity(z),glade);
    if(!density)continue;
    for(let row=0;row<30;row++){
     if(random()>density*.8)continue;
     const v=z+random()*4.5,bank=hill.river(v);
     const x=hill.center(v)+side*(row*6.15+random()*5.9);
     const shelfRun=!glade&&v<hill.shelf.z+23;
     const gap=shelfRun?11.6+9*smooth((v-hill.shelf.z+24)/47):25;
     if(abs(x-hill.piste(v))<gap||hill.bypass(v)&&abs(x-hill.center(v)-hill.bypass(v))<15)continue;
     if(bank&&abs(x-bank.x)<bank.radius+7)continue;
     const h=(9+random()*11)*(.77+.23*density);
     if(shelfRun&&abs(x-hill.piste(v))<9+h*.235)continue;
     if(glade&&(inGlade(x,v,h*.25+1)||abs(x)<32&&[-504,-248,-48].some(t=>abs(v-hill.home.z-t)<7)))continue;
     if(row<18)pine(b,x,v,h);
     else{
      // A simpler crown keeps the far treeline cheap to draw.
      const y=hill.height(x,v);
      b.add('pine',0x0d4855,x,y+h*.42,v,h*.26,h*.94,h*.26);
      b.add('pine',0xecf8ff,x,y+h*.63,v,h*.22,h*.76,h*.22);
     }
    }
   }
  }
  for(let z=Math.ceil(begin/35)*35;z<end&&z<hill.length;z+=35){
   if(unmarked(z))continue;
   const post=hill.piste(z)+side*21;
   if(poleClear(post,z,true)&&(!hill.range||z<hill.range.z+46||z>hill.range.z+491)&&!hill.river?.(z)&&
      (z<hill.lake.z+90||z>hill.lake.z+223))marker(b,post,z,blue);
   marker(b,hill.center(z)+side*(hill.half-3),z,red,3.1);
  }
  if(hill.falcon&&end>hill.home.z-515&&begin<hill.home.z){
   for(const entry of [-504,-248]){
    const z=hill.home.z+entry;
    if(z>=begin&&z<end)sign(tile,side*24,z,side>0?'‹  GLADES':'GLADES  ›','#00796f');
   }
   // Short turquoise dashes make each ski-through gap visible at speed.
   for(let z=Math.ceil(begin/6)*6;z<end;z+=6){
    const link=v=>hill.homeLanes(v).find(([x,w])=>w>7&&x*side>0)?.[0];
    const x=link(z),next=link(z+3);
    if(!x||!next||abs(x)<12||abs(x)>45)continue;
    stitch(b,x,z,next,z+3,.62,0x139b98);
   }
  }
  for(let z=Math.ceil(begin/6)*6;z<end;z+=6){
   const route=hill.bypass(z);
   if(abs(route)<4||inTown(z))continue;
   const lane=v=>hill.center(v)+hill.bypass(v)+side*10;
   stitch(b,lane(z),z,lane(z+3),z+3,.47,amber);
   if(z%24===0&&poleClear(lane(z),z,false))marker(b,lane(z),z,amber,2.7);
  }
 }
 for(const j of hill.woods){
  for(let z=max(begin,j.z+46*hill.s);z<min(end,j.z+181*hill.s);z+=4.2){
   for(let i=-36;i<38;i+=4.4){
    const tz=z+random()*3,dx=i+random()*3,dz=(tz-j.z)/hill.s;
    if(hypot(dx/42,(dz-114)/79)+.12*cos(dx*.22+dz*.15)>.98||random()<.11)continue;
    pine(b,hill.center(tz)+dx*hill.s,tz,7+random()*10);
   }
  }
 }
 b.finish();
}
function feather(parent,x,z,color,text){
 const root=group(parent,x,hill.height(x,z),z);
 tube(root,navy,0,2.75,.07,.055,5.8);
 const p=group(root,0,3.56,0);
 p.rotation.z=PI/2;
 box(p,color,0,0,0,4.5,1.06,.07);
 banner(p,text,0,0,-.045,4.41,.95,color===amber?'#fa511c':'#0a4674','#fff');
 for(let i=0;i<3;i++)box(root,white,0,.4+i*.23,0,.18,.116,.18);
}
function sign(parent,x,z,label,color){
 const root=group(parent,x,hill.height(x,z),z);
 for(const s of [-1,1])tube(root,navy,s*2.9,1.6,.15,.105,4.1);
 banner(root,label,0,3.35,0,8.1,1.65,color,'#fff');
}
function waypoints(){
 for(const j of hill.jumps){
  const z=j.z,root=group(resort),b=batch(root);
  tiles.push({tile:root,begin:z-370,end:z+45});
  if(j===hill.roll||j===hill.shelf||j===hill.home)continue;
  for(const s of [-1,1]){
   if(hill.falcon&&!j.big){
    marker(b,s*11,z,teal,2.7);
    sign(root,s*20,z-48,j.name.toUpperCase(),'#047e85');
    for(const dz of [0,-5])stitch(b,0,z+dz,s*10,z+dz,.32,teal);
    continue;
   }
   feather(root,s*12,z,amber,'AIR   0'+(j.i+1));
   sign(root,s*22,z-72,j.name.toUpperCase(),'#093961');
   for(let i=0;i<3;i++)for(let d=0;d<5;d++){
    const at=z-11-i*7-d;
    stitch(b,s*d*1.55,at,s*(d+1)*1.55,at-1,1.15,amber);
   }
   stitch(b,0,z-.8,s*12,z-.8,.58,amber);
   for(let k=15;k<72;k+=9)marker(b,s*12,z-k,amber,1.52);
  }
  if(j.side){
   const v=z-(hill.falcon?370:317)*hill.s;
   sign(root,hill.piste(v)+j.side*26,v,j===hill.village?'‹  ZERMATT':j===hill.fast?'260 km/h  ›':j.side===1?'‹  BYPASS':'BYPASS  ›','#e75019');
  }
  b.finish();
 }
 const root=group(resort),z=hill.length,y=hill.height(0,z);
 tiles.push({tile:root,begin:z-45,end:z+100});
 const checks=batch(root);
 for(let x=-120;x<=120;x+=10){
  for(let k=0;k<10;k++)for(let j=0;j<2;j++)
   checks.add('box',(j+k)%2?navy:white,x+k,y+.046,z+j,1,.05,1);
  if(x%30===0&&x!==0)feather(root,x,z,blue,'FINISH');
 }
 checks.finish();
 for(let i=-1;i<=1;i++)banner(root,'FINISH',i*30,y+6,z,30,2.7,'#10284a','#fff',true);
}
for(let z=-144;z<hill.length+185;z+=144)tileAt(z,z+144);
waypoints();
// Narrow, branching seams under the surface of the frozen tarn.
function lakeIce(){
 const z=hill.lake.z+151*hill.s,y=hill.height(0,z)+.055,lines=[];
 function seam(x,d,a,n){
  for(let i=0;i<n;i++){
   a+=(random()-.5)*1.1;
   const nx=x+sin(a)*(1+random()*4),nd=d+cos(a)*(1+random()*4);
   if(hypot(nx/54,nd/47)>.99)break;
   lines.push(x,y,z+d,nx,y,z+nd);x=nx;d=nd;
   if(n>7&&random()<.18)seam(x,d,a+.82,4);
  }
 }
 for(let i=0;i<24;i++)seam(random()*90-45,random()*70-35,random()*tau,11);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(lines,3));
 const tile=at(new T.LineSegments(g,new T.LineBasicMaterial({color:0xbaffff,transparent:true,opacity:.32})),resort);
 tiles.push({tile,begin:z-60,end:z+60});
}
lakeIce();
const startGate=group(scene),gates=new Map();
function startAt(z){
 startGate.clear();
 if(gates.has(z)){startGate.add(gates.get(z));return}
 const gate=group(startGate);gates.set(z,gate);
 for(const side of [-1,1]){
  feather(gate,side*4.55,z+3.4,blue,hill.falcon?'FALCON':'SKYFALL');
  const b=batch(gate);
  for(let i=-12;i<4;i+=2){
   const x=side*4.55,t=z+i;
   marker(b,x,t,amber,1.16);
   for(const h of [.36,.56,.76])stitch(b,x,t,x,t+2,.068,red,h);
  }
  b.finish();
 }
}
function setScene(r){
 const z=r.z,dir=new V(sin(r.yaw),0,cos(r.yaw));
 forestPlane.setFromNormalAndCoplanarPoint(dir,new V(r.x,0,z).addScaledVector(dir,-1.25));
 for(const t of tiles)t.tile.visible=t.begin<z+810&&t.end>z-135;
 startGate.visible=z<(r.start?hill.jumps[r.start-1].start:0)+45;
 sky.position.copy(camera.position);peaks.position.copy(camera.position);peaks.position.y-=315;
 sun.position.set(r.x-34,r.y+53,z-25);sun.target.position.set(r.x,r.y,z+7);
}

// Two high crossings in the run-ins, well clear of the flight paths.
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
if(hill.falcon){
 crossing(hill.lift.z,true);
 for(const lift of hill.valleyLifts)crossing(lift.z,false,lift);
}
else{crossing(74);crossing(hill.jumps[4].z-436)}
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