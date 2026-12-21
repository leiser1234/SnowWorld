'use strict';
// Triangular ends close the space under each pair of sloping roof planes.
function gableShape(){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,-.5,.5,0,-.5,0,1,-.5,-.5,0,.5,.5,0,.5,0,1,.5],3));
 g.setIndex([0,2,1,3,4,5,0,3,2,2,3,5,1,2,4,2,5,4,0,1,3,1,4,3]);
 const flat=g.toNonIndexed();flat.computeVertexNormals();return flat;
}
shapes.gable=gableShape();
const timber=0x533632,slate=0x344359,stone=0x837273;
const hearth=new T.MeshBasicMaterial({color:0xffb85d});
const litWindow=new T.MeshBasicMaterial({color:0xffdf9e});
function lodge(b,lot){
 const {x,z,w,d,angle,floors,tower}=lot;
 const a=cos(angle),s=sin(angle);
 // Uphill entrance, stepped masonry base on steep ground.
 const y=hill.height(x,z-lot.rz*.64),low=hill.height(x,z+lot.rz)-1;
 const wall=[0x8c4c31,0xbb7146,0xf0c69a,0xdbac83,0x995835,0xffe2bc][Math.floor(random()*6)];
 const roof=[0x314659,0x883f36,0x295357,0x593737][Math.floor(random()*4)];
 const h=3.25*floors,rise=w*(.19+.11*random());
 const add=(kind,c,X,Y,Z,W,H,D,rot=0)=>b.add(kind,c,x+a*X+s*Z,y+Y,z+a*Z-s*X,W,H,D,0,angle,rot);
 const block=(...v)=>add('box',...v);
 block(stone,0,(low-y)*.5,0,w+.12,max(1,y-low)+.1,d+.26);
 block(wall,0,h*.5,0,w,h,d);
 block(timber,0,h-1.45,0,w+.16,3.01,d+.14);
 add('gable',timber,0,h,0,w,rise,d+.1);
 const slope=atan(2*rise/w);
 for(const side of [-1,1]){
  const xx=side*(w*.25+.39),level=h+rise*.5-.39*Math.tan(slope);
  const width=(w*.5+1.36)/cos(slope);
  block(roof,xx,level,0,width,.53,d+3.16,-side*slope);
  block(white,xx,level+.44,0,width-.11,.49,d+3.04,-side*slope);
  block(timber,side*(w*.5-.24),h*.5,-d*.5,h*.019+.2,h,.38);
 }
 block(white,0,h+rise+.43,0,.7,.49,d+3.1);
 const front=-d*.5;
 const panes=max(3,Math.floor(w/3.25));
 // Side windows, projecting timber balconies and chalet shutters.
 for(let k=0;k<floors;k++){
  const Y=1.67+3.25*k,balcony=k&&((k+floors)%2||w>17);
  block(timber,0,Y-1.55,front-.09,w+.2,.26,.24);
  for(let i=0;i<panes;i++){
   const X=w*((i+.5)/panes-.5);
   if(!k&&i===Math.floor(panes/2)){
    block(timber,X,1.38,front-.16,2.17,2.8,.35);
    block(hearth,X,1.76,front-.36,1.36,1.32,.055);
    block(white,X,3,front-.72,3.5,.25,1.45);
    continue;
   }
   block(roof,X,Y,front-.13,2.14,2.11,.19);
   const glow=random();
   block(glow<.24?0x345770:glow<.72?litWindow:hearth,X,Y,front-.25,1.7,1.71,.09);
   block(timber,X,Y,front-.31,.096,1.79,.06);
  }
  for(const sign of [-1,1])for(let v=-1;v<=1;v++){
   block(random()<.32?0x294562:litWindow,sign*(w/2+.09),Y,v*d*.30,.18,1.65,1.68);
  }
  if(balcony){
   block(timber,0,Y-1.45,front-.86,w*.94,.21,1.8);
   block(timber,0,Y-.8,front-1.66,w*.94,.76,.13);
   block(white,0,Y-.34,front-1.66,w*.95,.18,.22);
   for(let X=-w*.43;X<w*.46;X+=1.2)block(wall,X,Y-.83,front-1.73,.17,.88,.14);
  }
 }
 // A cross-gabled entrance keeps large lodges distinct from small cabins.
 if(w>17&&!tower){
  const doorX=w*((Math.floor(panes/2)+.5)/panes-.5);
  const porch=front-1.05,pw=w*.29,ph=3.3;
  const peak=pw*.28;
  for(const side of [-1,1]){
   block(timber,doorX+side*pw*.43,ph/2,front-1.8,.29,ph,.28);
   block(roof,doorX+side*pw*.25,ph+peak*.5,porch,pw*.64,.24,2.72,-side*.51);
   block(white,doorX+side*pw*.25,ph+peak*.5+.17,porch,pw*.64,.17,2.85,-side*.51);
  }
  add('gable',timber,doorX,ph,porch,pw,peak,2.53);
  block(hearth,doorX,ph+.38,porch-1.28,1.26,.4,.09);
 }
 if(tower){
  block(0xe6ca9a,0,h+6,0,6.7,15,6.7);
  block(timber,0,h+13,0,7.4,1.2,7.4);
  add('pine',0x185165,0,h+20.2,0,6,14,6);
  add('ball',yellow,0,h+27.6,0,.77,.77,.77);
  add('ball',lights,0,h+9.55,-3.4,2.03,2.03,.14);
  block(navy,0,h+10.24,-3.59,.17,1.53,.13);
  block(navy,.54,h+9.55,-3.59,1.3,.18,.13);
 }else{
  const cx=w*.29*(random()<.5?1:-1);
  block(0x623933,cx,h+rise*.58,1.4,1.34,rise+3,1.14);
  block(white,cx,h+rise*1.08+1.5,1.4,1.68,.31,1.43);
  if(w>18){
   for(const sign of [-1,1]){
    block(roof,sign*w*.26,h+.61*rise,front*.41,2.9,1.65,2.8);
    block(litWindow,sign*w*.26,h+.61*rise,front*.41-1.44,1.92,1,.11);
    block(white,sign*w*.26,h+.61*rise+.98,front*.41,3.53,.36,3.16);
   }
  }
 }
}
// A full-depth barrel vault, open at both ends. The spring line is
// measured from the uphill snow so the camera also clears the arch.
function gatehouse(parent,b){
 const z=hill.archZ,depth=12,radius=10,base=hill.height(0,z-6),spring=base+5.8;
 const face=new T.Shape();
 face.moveTo(-18,-14);face.lineTo(-radius,-14);face.lineTo(-radius,0);
 face.absarc(0,0,radius,PI,0,true);
 face.lineTo(radius,-14);face.lineTo(18,-14);face.lineTo(18,13);
 face.lineTo(-18,13);face.closePath();
 const shell=new T.ExtrudeGeometry(face,{depth,bevelEnabled:false,curveSegments:24});
 const body=at(new T.Mesh(shell,forestMat(0xb9997b)),parent,0,spring,z-6);
 body.castShadow=body.receiveShadow=true;
 const block=(color,x,y,d,w,h,l,angle=0)=>b.add('box',color,x,spring+y,z+d,w,h,l,0,0,angle);
 for(const end of [-1,1]){
  const front=end*6.24;
  for(let k=0;k<25;k++){
   const a=(k+.5)*PI/25,key=k===12;
   block(key?0xffe2ab:k%2?0xd4b895:0xeaceaa,10.85*cos(a),10.85*sin(a),front,1.34,key?2.5:1.72,.68,a-PI/2);
  }
  for(const side of [-1,1]){
   for(let i=0;i<9;i++)block(i%2?0xd4b895:0xeaceaa,side*10.87,-.6-i*1.21,front,1.77,1.16,.69);
   block(0xf2d9ae,side*11,0,front,2.8,.64,1.06);
   block(stone,side*16.6,1.2,front,2.1,22,.82);
   block(navy,side*13.8,.6,front+end*.48,1.2,2.6,.7);
   block(hearth,side*13.8,.63,front+end*.89,.91,1.91,.29);
   block(red,side*14.1,7.4,front,3,6.5,.24);
   for(const a of [0,1])block(white,side*14.1,8,front+end*.17,a?2:.6,a?.6:2,.19);
  }
 }
 block(timber,0,15.9,0,36.4,6.6,12.6);
 block(slate,0,12.53,0,37,.59,13.6);
 block(white,0,12.87,0,37,.22,13.64);
 for(let i=-5;i<=5;i++){
  block(0x955333,i*3.1,15.95,-6.42,2.75,3.72,.28);
  block(i%3?litWindow:hearth,i*3.1,16,-6.6,1.87,2.92,.15);
  block(timber,i*3.1,16,-6.77,.17,3.1,.21);
  block(timber,i*3.1,16.47,-6.77,2,.16,.21);
 }
 b.add('gable',timber,0,spring+19,z,36.4,7.2,12.7);
 for(const side of [-1,1]){
  for(const [c,h] of [[slate,22.2],[white,22.89]])block(c,side*9.72,h,0,21.33,.79,16.4,-side*.377);
  block(timber,side*12.6,22,1,2,6,2);
  block(white,side*12.6,25,1,2.36,.5,2.36);
 }
 banner(parent,'Z E R M A T T',0,spring+20.92,z-6.48,15,2.85,'#852d29','#fff3d0');
 for(const v of [-4,0,4])for(const side of [-1,1]){
  b.add('box',navy,side*9.88,spring-1.61,z+v,.44,1.7,.63);
  b.add('box',lights,side*9.63,spring-1.6,z+v,.26,1.32,.43);
 }
}
function buildVillage(finish){
 const z0=finish?hill.length:hill.village.z,tile=group(resort),b=batch(tile),lots=[];
 tiles.push({tile,begin:z0-32,end:z0+(finish?220:470)});
 const clear=(x,z,rx,rz)=>{
  if(finish)return z-z0-rz>120||abs(x)>rx+24;
  if(abs(z-hill.archZ)<rz+10&&abs(x)<rx+21)return false;
  // Test the entire footprint against the curved routes, not only its centre.
  for(let dz=-rz;dz<=rz+1;dz+=1){
   for(const [cx,width] of townLanes(z+dz))if(abs(x-cx)<width+rx+1.3)return false;
  }
  return true;
 };
 function place(x,u,w,d,angle,floors,tower=false){
  const z=z0+u;
  const rx=abs(cos(angle))*(w/2+1.46)+abs(sin(angle))*(d/2+1.9);
  const rz=abs(sin(angle))*(w/2+1.46)+abs(cos(angle))*(d/2+1.9);
  if(!clear(x,z,rx,rz)||lots.some(o=>abs(o.x-x)<rx+o.rx+2.6&&abs(o.z-z)<rz+o.rz+3))return;
  lots.push({x,z,w,d,angle,floors,tower,rx,rz});
 }
 if(finish){
  place(5,147,28,15,.12,5,true);
  place(41,113,23,14,-.39,4);
  place(-50,94,27,16,.29,4);
 }else{
  gatehouse(tile,b);
  place(-25,124,13,10,-.06,4,true);
  place(89,195,29,14,.27,4);
  place(-28,415,18,10,.1,3);
 }
 // Large lodges first, then cabins in the gaps. No fixed rows or paired lots.
 for(let i=0;i<(finish?550:1350);i++){
  const u=finish?12+random()*174:99+random()*342,x=(random()-.5)*(finish?216:257);
  const large=i<(finish?65:170);
  const w=large?18+random()*11:10+random()*10;
  const d=(large?12:8)+random()*5;
  const a=(random()-.5)*(.42+abs(x)*.006);
  place(x,u,w,d,a,(large?3:2)+Math.floor(random()*3));
 }
 for(const o of lots)lodge(b,o);
 for(let i=0;i<(finish?145:265);i++){
  const z=z0+(finish?random()*175:86+random()*350),x=(random()-.5)*(finish?243:279);
  if(!clear(x,z,2.3,2.3)||lots.some(o=>abs(o.x-x)<o.rx+1&&abs(o.z-z)<o.rz+1))continue;
  pine(b,x,z,5+random()*12);
 }
 if(finish){
  const x=-19,z=z0+116,y=hill.height(x,z);
  pine(b,x,z,19);
  for(let j=0;j<55;j++){
   const h=3+j*.27,r=(19-h)*.255,angle=j*.87;
   b.add('ball',j%2?hearth:lights,x+sin(angle)*r,y+h,z+cos(angle)*r,.21,.21,.21);
  }
 }else{
  // Small lanterns outside both main trails. Leave junctions unobstructed.
  for(let u=105;u<436;u+=19){
   const z=z0+u;
   for(const x of [-12,12]){
    if(!clear(x,z,.15,.15))continue;
    const y=hill.height(x,z);
    b.add('tube',navy,x,y+1.85,z,.087,4,.087);
    b.add('box',hearth,x,y+3.98,z,.59,.78,.59);
    b.add('pine',navy,x,y+4.56,z,.66,.59,.66);
   }
  }
 }
 b.finish();
 return lots;
}
const villageLots=hill.falcon?buildVillage(false):[];
const baseLots=buildVillage(true);
function buildFinishApproach(){
 const start=hill.home.z+31,end=hill.length-2,lots=[];
 // Reserve every metre of each winding lane, the central finish corridor,
 // the lift stations and the low part of each ascending cable.
 const route=Array.from({length:Math.ceil(end-start)+1},(_,i)=>hill.homeLanes(start+i));
 function clear(x,z,rx,rz){
  if(abs(x)<rx+21||z-rz<start||z+rz>end)return false;
  for(const lift of hill.valleyLifts){
   if(abs(z-lift.z)<rz+8&&x*lift.side<rx-48)return false;
  }
  for(let i=Math.floor(z-rz-start);i<=Math.ceil(z+rz-start);i++){
   if(route[i].some(([cx,w])=>abs(cx-x)<rx+w+1.2))return false;
  }
  return !lots.some(o=>abs(o.x-x)<o.rx+rx+1.3&&abs(o.z-z)<o.rz+rz+1.7);
 }
 for(let i=0;i<3100;i++){
  const side=random()<.5?-1:1,z=mix(start,end,random()),x=side*(24+random()*101);
  const w=i<360?16+random()*10:9+random()*8,d=7+random()*6,angle=(random()-.5)*.64;
  const rx=(w/2+1.6)*cos(angle)+(d/2+2.3)*abs(sin(angle));
  const rz=(d/2+2.3)*cos(angle)+(w/2+1.6)*abs(sin(angle));
  if(!clear(x,z,rx,rz))continue;
  lots.push({x,z,w,d,angle,rx,rz,floors:2+Math.floor(random()*(abs(x)<51?2:4))});
 }
 for(let begin=start;begin<end;begin+=176){
  const tile=group(resort),b=batch(tile),stop=min(end,begin+176);
  tiles.push({tile,begin:begin-18,end:stop+18});
  for(const o of lots)if(o.z>=begin&&o.z<stop)lodge(b,o);
  for(let i=0;i<560;i++){
   const x=(random()-.5)*279,z=mix(begin,stop,random());
   if(clear(x,z,2.1,2.1))pine(b,x,z,6+random()*7);
  }
  for(let z=begin+6;z<stop;z+=22){
   for(const [cx,w] of hill.homeLanes(z)){
    const x=cx+Math.sign(cx)*(w+.65);
    if(abs(x)<23)continue;
    const y=hill.height(x,z);
    b.add('tube',navy,x,y+1.87,z,.092,4,.092);
    b.add('box',hearth,x,y+3.96,z,.54,.72,.54);
    b.add('pine',navy,x,y+4.52,z,.64,.61,.64);
   }
  }
  b.finish();
 }
 return lots;
}
const approachLots=hill.falcon?buildFinishApproach():[];

// Grow a fractured sheet outwards from the actual contact point.
// Only the surface changes. The physics continues on the solid lake.
const impacts=new Map();
function fracture(c){
 const root=group(scene,c.x,c.y+.018,c.z),edges=[],chips=[];
 const n=21,spokes=Array.from({length:n},(_,i)=>({a:tau*(i+random()*.66)/n,r:9+random()*17,x:0,z:0}));
 const line=(x,z,u,v,w)=>{
  const dx=u-x,dz=v-z,d=hypot(dx,dz)||1,a=dz*w/d,b=-dx*w/d;
  edges.push(x+a,0,z+b,x-a,0,z-b,u,0,v,u+a*.5,0,v+b*.5,u-a*.5,0,v-b*.5,x,0,z);
 };
 for(let level=1;level<=9;level++){
  for(let i=0;i<n;i++){
   const p=spokes[i],d=p.r*(level-.65*random())/9;
   const a=p.a+.102*(random()-.5),x=d*sin(a),z=d*cos(a);
   if(onLake(hill,x+c.x,z+c.z)<.72)continue;
   line(p.x,p.z,x,z,.17/(1+level*.46));
   const last=spokes[(i+n-1)%n];
   if(random()<.65/(1+.1*level))line(x,z,last.x,last.z,.055);
   if(level<4&&random()<.45)chips.push(p.x,.012,p.z,x,.012,z,last.x,.012,last.z);
   p.x=x;p.z=z;
  }
 }
 function sheet(data,color,opacity){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(data,3));
  return at(new T.Mesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity,depthWrite:false})),root);
 }
 const rim=sheet(edges,0x054c80,.94),web=sheet(edges,0xe4fcff,1),flash=sheet(chips,0xf3ffff,.83);
 rim.position.x=.09;web.position.y=.008;
 return {root,flash,web};
}
function iceImpacts(r){
 for(const [c,a] of impacts)if(!r.cracks.includes(c)){
  scene.remove(a.root);a.root.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});impacts.delete(c);
 }
 for(const c of r.cracks){
  if(!impacts.has(c))impacts.set(c,fracture(c));
  const {root,flash,web}=impacts.get(c),t=r.clock-c.when;
  root.scale.setScalar(.14+.86*(1-exp(-12*t)));
  flash.material.opacity=.08+.82*exp(-t*5);web.material.opacity=.76+.24*exp(-t*3);
 }
}

// Short overlapping fractures race ahead in the direction of travel.
// Re-sample the graded bed at every point so the network stays on the ice.
let currentBreak=null,nextCrack=0;
const sections=[];
function riverBreak(x,z,when){
 const rim=[],core=[],flakes=[];
 const surface=(u,v)=>hill.height(u,v)+.12;
 function branch(a,b,theta,n,w){
  for(let i=0;i<n;i++){
   theta+=(random()-.5)*1.02;
   const len=1+random()*2.7,c=a+sin(theta)*len,d=b+cos(theta)*len;
   if(!onRiver(hill,c,d))return;
   const ribbon=(out,width,lift)=>{
    const dx=cos(theta)*width,dz=-sin(theta)*width;
    const p=(u,v)=>[u,surface(u,v)+lift,v];
    const l=p(a+dx,b+dz),r=p(a-dx,b-dz),end=p(c,d);
    out.push(...l,...r,...end,...p(c+dx*.67,d+dz*.67),...p(c-dx*.67,d-dz*.67),...p(a,b));
   };
   ribbon(rim,w,0);ribbon(core,w*.41,.018);
   if(n>4&&random()<.42){
    const dir=theta+(random()<.5?-1:1)*(1+random()*.75);
    branch(c,d,dir,3,.082);
    const u=a+sin(dir)*1.1,v=b+cos(dir)*1.1;
    flakes.push(a,surface(a,b)+.04,b,c,surface(c,d)+.04,d,u,surface(u,v)+.04,v);
   }
   a=c;b=d;w*=.86;
  }
 }
 for(let i=0;i<10;i++)branch(x,z,i*tau/10+random()*.2,5,.215);
 const root=group(scene);
 function sheet(data,color,opacity){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(data,3));
  return at(new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide})),root);
 }
 sheet(rim,0x06375c,.97);
 sheet(core,0xcaffff,.98);
 const flash=sheet(flakes,0xe3ffff,.85);
 sections.push({root,flash,when});
}
function riverImpacts(r){
 const event=r.breakup;
 if(currentBreak!==event){currentBreak=event;nextCrack=0}
 for(let i=sections.length-1;i>=0;i--){
  const {root,flash,when}=sections[i],age=r.clock-when;
  if(!event||age>1.3||age<0){
   scene.remove(root);
   for(const obj of root.children){obj.geometry.dispose();obj.material.dispose()}
   sections.splice(i,1);
  }else flash.material.opacity=.08+.82*exp(-age*7);
 }
 if(!event||r.clock-event.when>3)return;
 const age=r.clock-event.when;
 while(nextCrack<=age){
  // Sweep from the landing point into a narrow band ahead of the skis.
  const ahead=nextCrack===0?0:7+random()*9;
  const elapsed=nextCrack-age;
  const x=nextCrack===0?event.x:r.x+sin(r.a)*ahead+r.vx*elapsed+random()*4-2;
  const z=nextCrack===0?event.z:r.z+cos(r.a)*ahead+r.vz*elapsed;
  if(onRiver(hill,x,z))riverBreak(x,z,event.when+nextCrack);
  nextCrack+=.085;
 }
}