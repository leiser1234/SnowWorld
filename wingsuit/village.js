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
function buildVillage(){
 const z0=hill.length,tile=group(resort),b=batch(tile),lots=[];
 tiles.push({tile,begin:z0-32,end:z0+220});
 const clear=(x,z,rx,rz)=>z-z0-rz>120||abs(x)>rx+24;
 function place(x,u,w,d,angle,floors,tower=false){
  const z=z0+u;
  const rx=abs(cos(angle))*(w/2+1.46)+abs(sin(angle))*(d/2+1.9);
  const rz=abs(sin(angle))*(w/2+1.46)+abs(cos(angle))*(d/2+1.9);
  if(!clear(x,z,rx,rz)||lots.some(o=>abs(o.x-x)<rx+o.rx+2.6&&abs(o.z-z)<rz+o.rz+3))return;
  lots.push({x,z,w,d,angle,floors,tower,rx,rz});
 }
  place(5,147,28,15,.12,5,true);
  place(41,113,23,14,-.39,4);
  place(-50,94,27,16,.29,4);
 // Large lodges first, then cabins in the gaps. No fixed rows or paired lots.
 for(let i=0;i<550;i++){
  const u=12+random()*174,x=(random()-.5)*216;
  const large=i<65;
  const w=large?18+random()*11:10+random()*10;
  const d=(large?12:8)+random()*5;
  const a=(random()-.5)*(.42+abs(x)*.006);
  place(x,u,w,d,a,(large?3:2)+Math.floor(random()*3));
 }
 for(const o of lots)lodge(b,o);
 for(let i=0;i<145;i++){
  const z=z0+random()*175,x=(random()-.5)*243;
  if(!clear(x,z,2.3,2.3)||lots.some(o=>abs(o.x-x)<o.rx+1&&abs(o.z-z)<o.rz+1))continue;
  pine(b,x,z,5+random()*12);
 }
  const x=-19,z=z0+116,y=hill.height(x,z);
  pine(b,x,z,19);
  for(let j=0;j<55;j++){
   const h=3+j*.27,r=(19-h)*.255,angle=j*.87;
   b.add('ball',j%2?hearth:lights,x+sin(angle)*r,y+h,z+cos(angle)*r,.21,.21,.21);
  }
 b.finish();return lots;
}
const baseLots=buildVillage();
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
const approachLots=buildFinishApproach();
for(const o of [...baseLots,...approachLots]){
 const y=hill.height(o.x,o.z-o.rz*.64);
 obstacle(o.x,o.z,o.rx-1,o.rz-1,y+3.25*o.floors+.24*o.w,'Lodge');
 if(o.tower)obstacle(o.x,o.z,4,4,y+3.25*o.floors+28,'Clock tower');
}
