'use strict';
// World X points left from behind the sled. Use driver-relative coordinates on the ice.
function point(t,l,h){
 return new V(t.x-l*cos(t.yaw)-h*sin(t.yaw)*sin(t.pitch),t.y+h*cos(t.pitch),
              t.z-l*sin(t.yaw)+h*cos(t.yaw)*sin(t.pitch));
}
function icePoint(t,q,up=0){
 const s=Slide.surface(t,q);
 return point(t,s.l,s.h+up);
}
function frame(o,d,l=0,h=0,bank=0){
 const t=Slide.at(d);
 o.position.copy(point(t,l,h));o.rotation.set(t.pitch,-t.yaw,-bank,'YXZ');
 return o;
}
let tiles=[];
const venues=new Map();
const wood=0x90472b,trim=0xd99655,steel=0x537491,fir=0x105260,coral=0xf53728;
const iceMap=document.createElement('canvas');iceMap.width=iceMap.height=512;
const pen=iceMap.getContext('2d');
pen.fillStyle='#e6faff';pen.fillRect(0,0,512,512);
for(let i=0;i<1600;i++){
 const u=random()*512,v=random()*512;
 pen.strokeStyle=random()<.6?'rgba(60,145,192,.095)':'rgba(255,255,255,.65)';
 pen.lineWidth=.7+random()*1.8;
 pen.beginPath();pen.moveTo(u,v);pen.lineTo(u+random()*9-4,v-random()*124);pen.stroke();
}
const tex=new T.CanvasTexture(iceMap);tex.colorSpace=T.SRGBColorSpace;
tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
const frost=new T.MeshPhongMaterial({side:T.DoubleSide,map:tex,vertexColors:true,
 specular:0xd7f7ff,shininess:25});
const snowMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const hard=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});
function ribbon(p,a,b,columns,sample,material,stride=1){
 const positions=[],uv=[],colors=[],idx=[];
 for(let j=0;j<=Math.ceil((b-a)/stride);j++){
  const d=min(b,a+j*stride),t=Slide.at(d);
  for(let i=0;i<columns;i++){
   const [v,c]=sample(t,i,d);
   positions.push(v.x,v.y,v.z);
   colors.push(...new T.Color(c).toArray());uv.push(i/(columns-1),d/10);
   if(j&&i){
    const k=j*columns+i;
    idx.push(k-columns-1,k-columns,k-1,k-1,k-columns,k);
   }
  }
 }
 const g=new T.BufferGeometry();
 for(const [name,data,n] of [['position',positions,3],['color',colors,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
 g.setIndex(idx);g.computeVertexNormals();
 const o=at(new T.Mesh(g,material),p);o.receiveShadow=true;return o;
}
function chute(p,a,b){
 // Keep the two flat seams at fixed vertices while each bank grows independently.
 const lanes=[0,.175,.345,.51,Slide.flat],steps=36,mid=lanes.length-1+steps;
 ribbon(p,a,b,mid*2+1,(t,i,d)=>{
  const side=i<mid?-1:1,k=abs(i-mid),j=k-lanes.length+1;
  const arc=Slide.bank(t,side).edge-Slide.flat;
  const q=side*(j<=0?lanes[k]:Slide.flat+arc*j/steps);
  const c=j===steps?0x6aa6cc:j>=steps-3?0x94c7ea:
    j===steps-5&&d%12<7?0x639ec8:j>19?0xaedff4:j>6?0xc7edf9:
    j===0?0xc9e7f6:k===2&&d<48?0x97c5de:0xf1fcff;
  return [icePoint(t,q),c];
 },frost);
 for(const side of [-1,1]){
  ribbon(p,a,b,10,(t,i,d)=>{
   const {l,h}=Slide.surface(t,Slide.bank(t,side).edge*side);
   const bands=[[0,-.025,steel],[0,.10,navy],[0,.26,Math.floor(d/4)%2?(Slide.index&&d>=Slide.curves[11].a&&d<Slide.curves[14].b?yellow:red):white],
    [0,.31,white],[.055,.38,white],[.39,.38,white],[.46,.31,steel],[.46,-.11,navy],
    [.29,-h-.55,0x7c9aae],[-abs(l),-h-.55,0x9eb9cf]];
   const [w,v,c]=bands[i];return [point(t,l+side*w,h+v),c];
  },hard).castShadow=true;
 }
}
function pineTree(b,x,y,z,h){
 b.add('box',0x694232,x,y+h*.19,z,h*.07,h*.42,h*.07);
 for(let k=0;k<3;k++){
  const r=h*(.239-.041*k),v=y+h*(.39+.194*k);
  b.add('pine',fir,x,v,z,r,.39*h,r);
  b.add('pine',white,x,v+.068*h,z,r*.93,h*.39,r*.93);
 }
}
function depth(d){
 return 1.3+10*max(0,sin((d-575)*PI/145))**2*(d>575&&d<720?1:0)
  +7*max(0,sin((d-940)*PI/145))**2*(d>940&&d<1085?1:0);
}
function offset(d,l){
 const v=point(Slide.at(d),l,0);
 v.y+=-depth(d)+(l<0?.26:-.20)*max(0,abs(l)-5)+.9*sin(d*.046+l*.18)*min(1,abs(l)/10);
 return v;
}
function landscape(tile,a,b){
 const batcher=batch(tile);
 const widths=Slide.index?[-16,-15,-12,-9,-7,-4,0,4,7,9,12,15,16]:[-43,-40,-21,-12,-7,-4,0,4,7,12,21,40,43];
 function terrain(t,i,d){
  // Keep the inner hillside inside the bend radius on the two tight hairpins.
  let l=widths[i];
  if(Slide.index&&t.k*l>0)l*=min(1,.87/(abs(t.k)*16));
  const v=offset(d,l);
  const cliff=i===0||i===widths.length-1;
  if(cliff)v.y-=100;
  return [v,cliff?0x8ba8c5:0xe7f5ff];
 }
 // The entrance crosses above the carousel exit. Leave the viaduct open below.
 const spanStart=Slide.carousel?Slide.carousel.a-68:Infinity;
 const spanEnd=Slide.carousel?Slide.carousel.b-140:Infinity;
 const ground=(u,v)=>{if(v>u)ribbon(tile,u,v,widths.length,terrain,snowMat,4)};
 ground(a,min(b,spanStart));ground(max(a,spanEnd),b);
 // Exposed rock face at the abutment, visible across the carousel.
 for(const edge of [spanStart,spanEnd])if(a<=edge&&b>edge){
  const start=edge===spanStart?edge:edge-4;
  ribbon(tile,start,start+4,widths.length,(t,i,d)=>{
   const v=offset(d,widths[i]),top=d===edge;
   if(!top)v.y-=96;
   return [v,top?0xc3d7ef:0x6688a8];
  },hard,4);
 }
 for(let d=a;d<b;d+=4){
  const t=Slide.at(d);
  if(d>=spanStart&&d<spanEnd){
   // Leave clear sightlines and overhead clearance where the two decks overlap.
   if(d%16===0&&(d<Slide.carousel.a-32||d>Slide.carousel.a+56)){
    batcher.add('box',steel,t.x,t.y-23,t.z,2.6,44.94,1.7,0,-t.yaw);
    batcher.add('box',navy,t.x,t.y-1.12,t.z,6.6,1,1.9,0,-t.yaw);
   }
   continue;
  }
  if(d%12===0)batcher.add('box',0x849db4,t.x,t.y-6,t.z,2.4,10.96,1.3,0,-t.yaw);
  for(const side of [-1,1]){
   if(Slide.index&&Slide.bridges.some(x=>abs(d-x)<12))continue;
   for(let j=0;j<3;j++){
    const l=side*(j*(Slide.index?3:9)+max(6,Slide.bank(t,side).radius+4.5)+random()*(Slide.index?3:8));
    if(d<38&&abs(l)<12||d>Slide.length-80&&d<Slide.length+75&&abs(l)<18)continue;
    const station=d+random()*4;
    if(Slide.index&&(abs(l)>15||l*Slide.at(station).k>.78))continue;
    const v=offset(station,l);
    if((d%104===0||d%132===0)&&j===1)chalet(batcher,v.x,v.y,v.z);
    else if(random()>.16)pineTree(batcher,v.x,v.y-1.5,v.z,4+j*2+random()*5);
   }
  }
 }
 batcher.finish();
}
function crowd(b,x,y,z){
 const coat=[red,navy,teal,0x3786e4,0xfca518,0xc54472,0x5941ad][Math.floor(random()*7)];
 const hat=random()>.55?white:navy;
 b.add('box',navy,x,y+.38,z,.32,.76,.35);
 b.add('box',coat,x,y+.99,z,.47,.77,.44);
 b.add('box',0xf6b286,x,y+1.46,z,.35,.37,.35);
 b.add('box',hat,x,y+1.66,z,.4,.18,.4);
 b.add('box',coat,x,y+1.79,z,.14,.14,.14);
 for(const s of [-1,1])b.add('box',coat,x+s*.33,y+1.12,z,.14,.65,.16,random()-.5,0,s*(random()*1.5-.75));
}
function bleachers(p,d,n,rows,margin=0){
 const base=frame(group(p),d),b=batch(base);
 for(const side of [-1,1]){
  for(let j=0;j<rows;j++){
   const x=side*(4.8+margin+j*.94);
   b.add('box',steel,x,j*.55-1.55,0,.97,2.65,n*.8);
   b.add('box',white,x,j*.55-.24,0,1,.13,n*.8);
   for(let i=0;i<n;i++)crowd(b,x,j*.55-.2,(i-n/2)*.8+random()*.25);
  }
  b.add('box',navy,side*(4+margin),.42,0,.23,1.63,n*.8);
  b.add('box',red,side*(4+margin),1.25,0,.27,.15,n*.8);
 }
 b.finish();
}
function arch(p,d,label,finish=false){
 const g=frame(group(p),d),b=batch(g),t=Slide.at(d);
 const w=max(3.9,Slide.bank(t,1).radius+1.62,Slide.bank(t,-1).radius+1.62);
 const y=max(4.58,t.left+2.9,t.right+2.9);
 for(const side of [-1,1]){
  b.add('box',navy,side*w,y/2-.65,0,.42,y+1.3,.52);
  b.add('box',coral,side*w,y-1.34,0,.45,.3,.55);
 }
 b.add('box',white,0,y+.66,0,w*2+.6,.23,.6);
 b.add('box',navy,0,y,0,w*2+.38,1.18,.57);
 b.add('box',finish?red:0x1bbcc1,0,.015,0,Slide.flat*2,.023,.24);
 banner(g,label,0,y,-.301,8.1,1.17,'#102946','white',true);b.finish();
}
// Snow-covered spectator crossings, each spanning the whole chute. The deck
// clears the tallest rim throughout the crossing, including the uphill entrance.
function overpass(p,d,i){
 const g=frame(group(p),d),b=batch(g),half=[5,7,6,5,8][i];
 const steelSpan=i%2===1,beam=steelSpan?navy:wood,accent=steelSpan?teal:trim;
 let h=5.15;
 for(let j=-half;j<=half;j++){
  const t=Slide.at(d+j);
  h=max(h,t.left+1.85,t.right+1.85);
 }
 for(const s of [-1,1]){
  b.add('box',steel,s*8,h-8,0,3.1,15.9,half*2);
  b.add('box',beam,s*6.4,h-7,0,.32,13.5,half*2);
  for(let z=-half;z<=half;z+=2){
   b.add('box',beam,s*6.1,h-6.5,z,.48,13,.42);
   b.add('box',accent,s*5.24,h-1.38,z,.31,2.85,.32,0,0,s*.71);
  }
  b.add('box',beam,0,h+1.97,s*half,34,.14,.2);
  b.add('box',accent,0,h+1.46,s*half,34,.09,.12);
  for(let x=-16;x<=16;x++)b.add('box',beam,x,h+1.42,s*half,.12,1.19,.12);
 }
 for(let z=-half;z<=half;z+=2){
  b.add('box',beam,0,h,z,13,.46,.45);
  b.add('box',lights,0,h-.25,z,3.3,.055,.17);
 }
 b.add('box',beam,0,h+.35,0,34,.8,2*half+.38);
 b.add('box',white,0,h+.87,0,34.2,.24,2*half+.52);
 for(let j=-9;j<=9;j++)crowd(b,.76*j,.99+h,-half+.7+random()*.3);
 const names=['SLINGSHOT','WEDGE','WHISTLER','LYNX','SHIVER'];
 banner(g,names[i],0,h+.31,-half-.26,8.6,1.04,steelSpan?'#075b71':'#ac2824','white',true);
 b.finish();
}
function bridge(p,d,covered=false){
 if(covered){
  // Follow the bend with each bay so the roof and supports stay outside the ice.
  for(let i=-22;i<=22;i+=4){
   const bay=frame(group(p),d+i,0,Slide.index ? .65:0),bb=batch(bay);
   for(const side of [-1,1])bb.add('box',wood,side*4.2,1.3,0,.32,6.5,.25);
   bb.add('box',wood,0,4.55,0,8.7,.36,.3);
   bb.add('box',wood,0,4.97,0,12.5,.56,4.6);
   bb.add('box',white,0,5.35,0,12.9,.22,4.7);
   bb.add('box',wood,4.36,2,0,.22,6,4.48);
   bb.add('box',lights,0,4.32,0,2.8,.09,.18);
   bb.finish();
   if(i===-22)banner(bay,'THE GALLERY',0,4.91,-2.36,7,.95,'#15456a');
  }
  return;
 }
 const g=frame(group(p),d),b=batch(g);
 const length=4;
 g.translateY(2.05);
 for(let z=-2;z<=2;z+=2){
  for(let side of [-1,1])b.add('box',wood,side*5.9,-.2,z,.32,10.8,.25);
  b.add('box',wood,0,4.55,z,12,.36,.3);
 }
 b.add('box',wood,0,4.97,0,10,.56,length+.6);
 b.add('box',white,0,5.35,0,10.4,.22,length+.7);
 for(let i=-6;i<=6;i++)crowd(b,i*.65,5.45,0);
 b.add('box',wood,0,6.35,-2,9,.14,.17);
 for(let i=-4;i<=4;i++)b.add('box',trim,i,5.9,-2,.13,1,.15);
 banner(g,Slide.name.toUpperCase(),0,4.91,-length/2-.36,7,.95,'#15456a');b.finish();
}
function flag(p,x,y,z,i){
 const g=group(p,x,y,z);
 tube(g,steel,0,0,0,.042,5.4);
 const palette=[['#ff3536','white','#ff3536'],['#191f37','#f32322','#ffc522'],
 ['#0054b4','white','#f73238'],['#008c50','white','#ed3039'],
 ['#ff3035','white','#ff3035'],['#1e5aaf','#ffcf1b','#1e5aaf']][i%6];
 const face=group(g,Math.sign(x)*.62,2.05,0);
 face.rotation.y=-Math.sign(x)*.54;
 palette.forEach((c,k)=>{
  const flat=i%6===1||i%6===4;
  box(face,c,flat?0:(k-1)*.407,flat?(1-k)*.28:0,0,flat?1.22:.41,flat?.28:.28*3,.05);
 });
 if(i%6===5)box(face,'#ffcf1b',.15,0,0,.15,.84,.063);
 if(i%6===0){
  box(face,'#ff3536',0,0,0,.43,.85,.065);
  box(face,white,0,0,0,.16,.6,.068);box(face,white,0,0,0,.57,.16,.07);
 }
}
function lodge(p){
 const g=frame(group(p),0),b=batch(g);
 for(const side of [-1,1]){
  b.add('box',wood,side*4.64,-.3,1,3.32,.59,23);
  b.add('box',wood,side*6.3,1.9,1,.27,5,23);
  for(let z=-9;z<=12;z+=3){
   b.add('box',wood,side*3.56,2.39,z,.33,5.38,.38);
   b.add('box',trim,side*3.58,3.9,z,.39,.35,.42);
   b.add('box',lights,side*3.54,2.9,z-.22,.19,.48,.12);
   b.add('box',lights,side*6.14,2,z, .16,1.99,2.5);
   if(z<9)b.add('box',wood,side*2.12,4.55,z,3.7,.3,.32,0,0,side*-.55);
   if(z>=0)crowd(b,side*4.25,0,z+1);
  }
  b.add('box',navy,side*3.28,1.15,1,.17,1.24,22);
  b.add('box',red,side*3.28,1.85,1,.18,.14,22);
 }
 b.add('box',0x653b2a,0,5.47,1,13,.38,23);
 b.add('box',wood,0,4.65,12,8,.69,.4);
 b.add('box',white,0,5.74,1,13.4,.26,23.6);
 b.finish();
 banner(g,'SNOWWORLD    /    '+Slide.name.toUpperCase(),0,3.97,11.76,6.18,.85);
 for(let i=0;i<6;i++)flag(g,(i%2?1:-1)*3.8,.46,15+i*2.5,i);
 for(const side of [-1,1]){
  box(g,steel,.345*side,.006,17,.048,.016,46);
  box(g,red,side*.579,.012,41,.085,.016,14);
 }
 box(g,teal,0,.007,43,1.20,.015,.23);
}
function buildTrack(root){
 seed=365+Slide.index*203;
 for(let a=-16;a<Slide.end;a+=80){
  const tile=group(root),b=min(Slide.end,a+80);
  tiles.push({a,b,tile});chute(tile,a,b);landscape(tile,a,b);
  const within=d=>a<=d&&d<b;
  if(within(0)){lodge(tile);bleachers(tile,32,19,3)}
  for(const c of Slide.curves)if(within(c.a)){
   const d=c.a-5,s=c.dir,f=frame(group(tile),d);
   const l=s*max(3.5,Slide.bank(Slide.at(d),-s).radius+1.57);
   const lift=max(0,c.height-2.68);
   box(f,navy,l,2+lift/2,.12,.17,6+lift,.19);
   banner(f,String(c.i+1).padStart(2,'0')+'   '+c.name.toUpperCase(),l,4.36+lift,0,3.4,.72,'#094579');
   banner(f,s>0?'› › ›':'‹ ‹ ‹',l,3.66+lift,0,2.13,.54,'#f34a2f');
  }
  for(const c of Slide.curves){
   const s=c.dir;
   for(let m=c.a+10;m<c.b;m+=12)if(within(m)){
    const gate=frame(group(tile),m);
    const x=s*(Slide.bank(Slide.at(m),-s).radius+1.32);
    box(gate,red,x,1.12,0,.12,3.48,.16);
    box(gate,white,x,2.7,0,.14,.29,.18);
   }
  }
  Slide.splits.forEach((d,i)=>{if(within(d))arch(tile,d,i===5?'FINISH':'SPLIT   0'+(i+1),i===5)});
  Slide.bridges.forEach((d,i)=>{
   if(within(d)){
    if(Slide.index)overpass(tile,d,i);
    else bridge(tile,d);
   }
  });
  if(within(Slide.gallery))bridge(tile,Slide.gallery,true);
  if(within(Slide.length)){
   const margin=Slide.index?1.5:0;
   bleachers(tile,Slide.length-7,54,9,margin);bleachers(tile,Slide.length+40,54,8);
   for(let i=0;i<18;i++)flag(frame(group(tile),Slide.length-31+i*5),(i%2?1:-1)*(4+margin),1.12,0,i);
  }
  if(within(Slide.length+141))arch(tile,Slide.length+141,'SNOWWORLD');
 }
 // Distant snow slopes fill the valley behind the close course tiles.
 ribbon(root,-16,Slide.end,25,(t,i,d)=>{
  const l=(i-12)*24;
  // Run the valley under the lowest winding, even when track Z reverses.
  const c=Slide.carousel;
  const below=c?clamp((d-c.a+252)/180,0,1)*clamp((c.b+176-d)/180,0,1):1;
  const y=t.y-26-62*below+abs(l-t.x)*.112+4*cos(l*.018+d*.04);
  return [new V(l,y,t.z),0xd2e9fc];
 },snowMat,12);
}
function showCourse(index){
 const course=Slide.select(index);
 if(!venues.has(course)){
  const root=group(scene);
  tiles=[];
  buildTrack(root);
  venues.set(course,{root,tiles});
 }
 for(const [key,v] of venues)v.root.visible=key===course;
 tiles=venues.get(course).tiles;
}
function visibility(d){
 for(const o of tiles)o.tile.visible=(o.b>d-33&&o.a<d+278)||!!(Slide.carousel&&o.a<Slide.carousel.b+64&&o.b>Slide.carousel.a-96&&d>Slide.carousel.a-192&&d<Slide.carousel.b+96);
}
