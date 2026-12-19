'use strict';
const T=THREE,V=T.Vector3,$=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({canvas:$('snow'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.autoClear=false;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.08,1000);
const skyLight=new T.HemisphereLight(0xd9efff,0xadb7e3,1.82),sun=new T.DirectionalLight(0xffedd6,1.97);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:156});
sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.028;sun.shadow.bias=-.0002;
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
let resort,tiles=[],flags=[],splitSigns=[],trailMaterials=[],owned=[],nightOn=false;
const lights=new T.MeshBasicMaterial({color:0xfff2be});
function lighting(on){
 nightOn=on;sky.material.uniforms.night.value=+on;
 skyLight.color.set(on?0x9db8ff:0xd9efff);skyLight.groundColor.set(on?0x6271c7:0xadb7e3);
 skyLight.intensity=on?1.1:1.82;sun.color.set(on?0xc4e8ff:0xffedd6);sun.intensity=on?1.72:1.97;
 scene.fog.color.set(on?0x203566:0xcadfee);scene.fog.density=on?.0058:.0044;
 for(const m of ridgeMaterials)m.color.set(on?0x314678:0xffffff);
 for(const {geo,day,night} of trailMaterials)geo.setAttribute('color',on?night:day);
}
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
   const key=kind+(c.uuid||c);
   if(!pieces.has(key))pieces.set(key,{kind,c,parts:[]});
   helper.position.set(x,y,z);helper.rotation.set(rx,ry,rz,'YXZ');helper.scale.set(w,h,d);helper.updateMatrix();
   pieces.get(key).parts.push(helper.matrix.clone());
  },
  finish(){
   for(const {kind,c,parts} of pieces.values()){
    const o=at(new T.InstancedMesh(shapes[kind],forestMat(c),parts.length),parent);
    parts.forEach((matrix,i)=>o.setMatrixAt(i,matrix));
    o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();owned.push(o);
   }
  }
 };
}
const snowSurface=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
// Staggered chalet windows and course-side fencing distinguish the two valleys.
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
function fence(b,c,z,sign){
 const x=c.center(z)+sign*13.5,y=c.height(x,z),dz=4;
 const x2=c.center(z+dz)+sign*13.5,y2=c.height(x2,z+dz);
 const run=hypot(x2-x,dz);
 b.add('tube',red,x,y+.69,z,.055,1.65,.055);
 for(const lift of [.4,.69,.98,1.27]){
  b.add('box',red,(x+x2)/2,(y+y2)/2+lift,z+dz/2,.065,.115,hypot(run,y2-y)+.12,
   atan2(y-y2,run),atan2(x2-x,dz),0);
 }
}
function section(track,start,end){
 const tile=group(resort),b=batch(tile),cols=88,rows=Math.ceil(end-start);
 tiles.push({tile,start,end});
 const geo=new T.PlaneGeometry(1,1,cols,rows),pos=geo.attributes.position,day=new T.BufferAttribute(new Float32Array(pos.count*3),3),night=day.clone();
 for(let i=0;i<=rows;i++){
  const z=mix(start,end,i/rows),center=track.center(z);
  for(let j=0;j<=cols;j++){
   const u=(j-cols/2)/(cols/2),off=u*(28+75*u**4),x=center+off,index=i*(cols+1)+j;
   pos.setXYZ(index,x,track.height(x,z),z);
   const side=Math.abs(off),line=bell(side-10.4,.54),rut=.012*cos(off*5.2),rough=smooth((side-11)/13);
   const glint=.007*sin(x*4+z*.52)+rut+rough*(.083*sin(z*.33+off*.9)-.08);
   day.setXYZ(index,.86+glint-.41*line,.94+glint-.21*line,1+glint-.07*line);
   // Overlapping pools of cold light from alternating sides of the piste.
   const flood=.25+.92*bell(side-4,15)*(.63+.37*cos(z*.121+1.24*sin(off*.13)));
   night.setXYZ(index,flood*.76+glint*.6-.14*line,flood*.97+glint*.6-.09*line,flood*1.28+glint*.6+.12);
  }
 }
 geo.setAttribute('color',day);geo.computeVertexNormals();owned.push(geo);trailMaterials.push({geo,day,night});
 at(new T.Mesh(geo,snowSurface),tile).receiveShadow=true;
 for(const sign of [-1,1]){
  const village=(track.id===3||track.id===1)&&end>110&&end<track.length-90&&sin(end*.033)*sign>.36;
  const cabinZ=start+34;
  if(village){
   const x=track.center(cabinZ)+sign*21;
   chalet(b,x,track.height(x,cabinZ),cabinZ);
  }
  if(track.type===2||track.id===2){
   for(let z=Math.ceil(start/4)*4;z<end&&z<track.length-46;z+=4){
    if(z>12&&sin(z*.029+track.seed)*sign>.24)fence(b,track,z,sign);
   }
  }
  for(let z=start+1;z<end;z+=3.9+random()*2){
   for(let j=0;j<6;j++){
    if(random()<(j===0?.43:.14))continue;
    const tz=z+random()*3,side=15+j*8+random()*6;
    if((tz>track.length-47&&side<35)||(village&&side<31&&Math.abs(tz-cabinZ)<11))continue;
    const x=track.center(tz)+sign*side,y=track.height(x,tz);
    const h=(4.4+random()*8.3)*(j?.96:.78)*(track.id===4?.75:1);
    if((track.id===4||track.id===1)&&random()<.35){
     b.add('rock',0x738aa5,x,y-.1,tz,h*.34,h*.43,h*.42,0,random());
     b.add('rock',white,x,y+.23*h,tz,h*.34,h*.27,h*.39);
     continue;
    }
    b.add('tube',0x554044,x,y+h*.21,tz,h*.033,h*.49,h*.033);
    for(let k=0;k<4;k++){
     const w=(.22-k*.036)*h,H=(.39-k*.03)*h,Y=y+(.38+k*.164)*h;
     b.add('pine',track.id===3?0x0b5156:0x124859,x,Y,tz,w,H,w);
     b.add('pine',0xf1faff,x,Y+h*.05,tz,w*.96,H*.93,w*.96);
    }
   }
  }
  for(let z=Math.ceil(start/12)*12;z<end&&z<track.length-30;z+=12){
   const x=track.center(z)+sign*11.4,y=track.height(x,z);
   b.add('tube',navy,x,y+.78,z,.045,1.64,.045);
   b.add('box',sign===1?red:teal,x,y+1.33,z,.17,.56,.17);
   b.add('box',lights,x,y+1.52,z,.18,.087,.18);
  }
 }
 b.finish();
}
function stadium(c){
 const z=c.length,x=c.center(z),y=c.height(x,z);
 const stands=group(resort,x,y,z),b=batch(stands);
 tiles.push({tile:stands,start:z-65,end:z+160});
 for(const s of [-1,1]){
  for(let j=0;j<6;j++){
   const xx=s*(14+j*1.2),yy=.48+j*.79;
   b.add('box',navy,xx,yy-2,0,1.3,4,49);
   b.add('box',white,xx,yy,0,1.31,.12,49);
   for(let i=-22;i<=22;i++){
    const col=[teal,red,navy,yellow,0x7464d6,0x1086ed][Math.floor(random()*6)];
    const base=yy+.5+random()*.22;
    b.add('box',col,xx,base,i,.52,1.08,.58);
    b.add('ball',0xffb287,xx,base+.67,i,.23,.255,.23);
    b.add('ball',col,xx,base+.81,i,.252,.19,.25);
    if(random()<.55)b.add('box',col,xx,base+.54,i+.43,.18,.8,.18,.46);
   }
  }
  for(const i of [-23,0,23])b.add('box',navy,s*21,4,i,.3,8.5,.3);
  b.add('box',navy,s*17.8,8.1,0,8,.41,49,0,0,s*-.12);
  b.add('box',red,s*13.82,8.55,0,.20,.61,49);
  b.add('box',lights,s*13.78,8.13,0,.27,.18,49);
  b.add('box',teal,s*12,.6,0,.22,1.36,52);
  for(let i=-23;i<=24;i+=7)b.add('box',white,s*11.86,.62,i,.09,1.34,1.1,.5);
 }
 b.finish();
}
function arch(c,z,finish){
 const x=c.center(z),y=c.height(x,z),w=finish?22:13,h=finish?7:5.4;
 const root=group(resort,x,y,z);
 tiles.push({tile:root,start:z-5,end:z+5});
 for(const s of [-1,1]){
  box(root,navy,s*w/2,h*.5,0,.65,h+1.5,.71);
  box(root,red,s*w/2,1.17,0,1,2.5,.92);
  for(let j=0;j<3;j++)box(root,white,s*w/2,2.92+j*.53,-.363,.6,.19,.04).rotation.z=s*.44;
  box(root,lights,s*w/2,h+.91,0,.43,.21,.4);
 }
 box(root,navy,0,h,0,w+.81,1.66,.69);
 box(root,teal,0,h+.81,0,w+.86,.127,.76);
 banner(root,finish?'FINISH':c.name.toUpperCase(),0,h,-.356,w,1.59,'#0c2542','white',finish);
 if(finish){
  for(let i=0;i<32;i++)for(let j=0;j<2;j++)box(root,(i+j)%2?navy:white,(i-15.5)*w/32,.046-j*.02,j*.58,w/32,.06,.59);
 }
}
function slalomPole(obj,c,g,color){
 const x=g.poleX,z=g.z,y=c.height(x,z),s=g.pass;
 tube(obj,color,x,y+1.23,z,.073,2.56);
 for(const h of [.24,.38,2.32])tube(obj,white,x,y+h,z,.076,.082);
 // A single upright and a directional tab on the side the skier must pass.
 box(obj,color,x+s*.44,y+1.82,z,.93,.62,.065);
 for(const dir of [-1,1]){
  box(obj,white,x+s*.5,y+1.82+dir*.093,z-.04,.339,.084,.02).rotation.z=-dir*s*.65;
 }
 // Short chevrons on the snow point in the same direction at low camera angles.
 for(const dir of [-1,1]){
  const mark=box(obj,color,x+s*1.02,c.height(x+s,z+dir*.245)+.055,z+dir*.245,1.03,.034,.154);
  mark.rotation.set(atan((c.height(x,z-.5)-c.height(x,z+.5))),s*dir*.52,0);
  mark.castShadow=false;
 }
}
function buildResort(c,free){
 if(resort)scene.remove(resort);
 owned.forEach(o=>o.dispose());owned=[];tiles=[];flags=[];splitSigns=[];trailMaterials=[];
 resort=group(scene);seed=c.seed;
 for(let start=-90;start<c.length+190;start+=108)section(c,start,start+108);
 arch(c,12,false);arch(c,c.length,true);stadium(c);
 if(!free){
  for(const [i,g] of c.gates.entries()){
   const obj=group(resort),color=g.combo?yellow:i%2?0x0773fc:red;
   flags.push({obj,z:g.z});
   if(g.pass){
    slalomPole(obj,c,g,color);
    continue;
   }
   const scale=c.type===2?.75:1;
   const band=box(obj,color,g.x,c.height(g.x,g.z)+.048,g.z,g.width,.022,.14);
   band.receiveShadow=false;band.castShadow=false;
   for(let s of [-1,1]){
    const x=g.x+s*g.width*.5,y=c.height(x,g.z);
    for(let j=0;j<=1;j++)tube(obj,color,x+s*j*1.1*scale,y+1.13,g.z,.056,2.34);
    box(obj,color,x+s*.55*scale,y+1.57,g.z,1.13*scale,.85,.055);
    box(obj,white,x+s*.55*scale,y+1.61,g.z-.04,.55*scale,.138,.037).rotation.z=s*.36;
    box(obj,white,x,y+.26,g.z,.13,.39,.13);
   }
  }
  c.splits.forEach((z,i)=>{
   const obj=group(resort);
   for(let s of [-1,1]){
    const x=c.center(z)+s*12,y=c.height(x,z);
    box(obj,navy,x,y+1.4,z,.15,3,.15);
    banner(obj,'SPLIT 0'+(i+1),x,y+2.53,z,3.67,.94,'#09274a','#69fff1');
   }
   splitSigns.push({obj,z});
  });
 }
 lighting(nightOn);
}
function setScene(c,r,menu){
 const z=r.z;
 const direction=new V(sin(r.yaw),0,cos(r.yaw));
 forestPlane.setFromNormalAndCoplanarPoint(direction,new V(r.x,0,z).addScaledVector(direction,-1.25));
 for(const t of tiles)t.tile.visible=t.start<z+455&&t.end>z-115;
 for(const f of flags)f.obj.visible=f.z<z+213&&f.z>z-.33;
 for(const t of splitSigns)t.obj.visible=t.z<z+160&&t.z>z-18;
 sky.position.copy(camera.position);peaks.position.copy(camera.position);peaks.position.y-=143;
 sun.position.set(r.x-34,r.y+53,z-25);sun.target.position.set(r.x,r.y,z+7);
}
