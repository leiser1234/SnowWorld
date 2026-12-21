'use strict';
// Faceted ice vault. The physics and the mesh sample the same path in
// downhill metres, so even the last few metres are a real ski-through.
function createCrevasse(){
 const root=group(resort),start=hill.roll.z;
 tiles.push({tile:root,begin:start-440,end:start+460});
 let seed=7919;
 const draw=()=>{seed=seed*16807%2147483647;return seed/2147483647};
 const positions=[],colors=[];
 const tint=hex=>new T.Color(hex);
 const blend=(a,b,k)=>a.clone().lerp(b,clamp(k));
 function tri(a,b,c){
  const d=.83+draw()*.25;
  for(const v of [a,b,c]){
   positions.push(v.x,v.y,v.z);colors.push(v.c.r*d,v.c.g*d,v.c.b*d);
  }
 }
 function quad(a,b,c,d){
  if(draw()<.5){tri(a,b,c);tri(c,d,a)}else{tri(b,c,d);tri(d,a,b)}
 }
 const frost=tint(0xc4fcff),deep=tint(0x08316c),ocean=tint(0x0a72ab),glow=tint(0x6deeff);
 // Fluted ice columns and long bands of changing light along the ceiling.
 function surface(u,k,outer=false){
  const z=start+u,p=hill.pass(z),t=k/24,angle=PI*t;
  const base=hill.height(p.x,z);
  const rough=(1-p.pinch)*(.05*sin(k*2.7+u*.1)+.028*cos(k*4-u*.23)+draw()*.034);
  const x=p.x-p.width*cos(angle)*(1+rough);
  const y=base+(k===0||k===24?-2:p.roof*(.37+.63*sin(angle))*(1+rough));
  const rib=.5+.5*cos(k*1.36+sin(u*.072)*1.3+u*.026);
  const wave=.5+.5*sin(u*.083+cos(k*.43)+1.2*sin(u*.023));
  const shine=bell(u+92,17)+bell(u-443,28)+.7*bell(u-100,26)+.6*bell(u-242,33);
  let c=blend(deep,ocean,.17+.54*rib+.3*wave);
  c=blend(c,glow,.32*shine+.27*wave*rib+.19*(1-sin(angle)));
  if(k%6===1)c=blend(c,frost,.16+draw()*.18);
  if(outer)c=blend(c,frost,.55+draw()*.42);
  return {x,y,z,c};
 }
 const rings=[];
 for(let i=0;i<=180;i++){
  const u=mix(-92,443,i/180),row=[];
  for(let k=0;k<=24;k++){
   const v=surface(u,k);
   row.push(v);
   if(i&&k)quad(rings[i-1][k-1],rings[i-1][k],v,row[k-1]);
  }
  rings.push(row);
 }
 // The snowy face is built around an open arch rather than a solid plane.
 const z0=start-92,p=hill.pass(z0),floor=hill.height(p.x,z0);
 let previous=rings[0];
 for(let n=1;n<=4;n++){
  const ring=previous.map((v,k)=>{
   const a=PI*k/24,edge=k===0||k===24;
   const distance=[0,1.7,6,21,52][n];
   const snow=n===4||n===1;
   return {x:v.x-distance*cos(a)*(.82+.3*draw()),y:edge?floor-5:v.y+distance*(.5+.58*sin(a))*(.8+draw()*.38),
    z:z0+[-1,-.6,1,10,34][n]+draw()*n,c:blend(n===3?deep:ocean,snow?frost:glow,snow?.66+.33*draw():.12+draw()*.6)};
  });
  for(let k=1;k<ring.length;k++)quad(previous[k-1],ring[k-1],ring[k],previous[k]);
  previous=ring;
 }
 // Long translucent-looking shards with uneven six-sided cross sections.
 // Their root is embedded in the vault. Tips stay above the travel corridor.
 function spike(x,y,z,len,w){
  const phase=draw()*tau;
  const tip={x:x+(draw()-.5)*w*.8,y:y-len,z:z+(draw()-.5)*w*.8,c:frost};
  let a,b;
  for(let i=0;i<=6;i++){
   const t=phase+i*PI/3;
   const r=w*(.83+.14*cos(3*t));
   const c=blend(ocean,frost,.12+.73*abs(cos(t+.7)));
   const top={x:x+cos(t)*r,y:y+len*.16,z:z+sin(t)*r,c};
   const mid={x:x+cos(t)*r*.57,y:y-len*.38,z:z+sin(t)*r*.57,c:blend(c,glow,.43)};
   if(i){quad(a,b,mid,top);tri(b,mid,tip)}
   a=top;b=mid;
  }
 }
 for(let i=3;i<167;i++){
  const u=rings[i][0].z-start,q=hill.pass(start+u);
  if(q.pinch>.66)continue;
  const count=2+Math.floor(draw()*4);
  for(let j=0;j<count;j++){
   const k=2+Math.floor(draw()*21);
   const v=rings[i][k],growth=q.grow*(1-q.pinch);
   const ceiling=v.y-hill.height(q.x,v.z);
   const length=min((.7+draw()**2*(3+13*growth))*(1-q.pinch),ceiling-6.4);
   if(length>.36)spike(v.x,v.y+.18,v.z,length,.14+length*(.05+.078*draw()));
  }
 }
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 at(new T.Mesh(mesh,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})),root);
 // Serrated outer peaks rise above the glacier on both sides of the approach.
 const b=batch(root);
 for(const sign of [-1,1])for(let u=-353;u<422;u+=7+draw()*11){
  const z=start+u,q=hill.pass(z);
  for(const dx of [35,73,113]){
   const x=q.x+sign*(q.width+dx+draw()*13),y=hill.height(x,z);
   const height=(32+draw()*85)*q.approach,w=12+20*draw(),tilt=-sign*.14;
   b.add('rock',0x46699a,x,y-height*.22,z,w,height,w*1.21,.11,.6,tilt);
   b.add('rock',white,x+sign*.06*height,y+height*.23,z,w*.79,height*.61,w*.95,.11,.6,tilt);
  }
 }
 b.finish();
}
if(hill.falcon)createCrevasse();
const daylight=skyLight.color.clone(),sunlight=sun.color.clone(),mist=scene.fog.color.clone();
const caveLight=new T.Color(0x75eaff),caveSun=new T.Color(0x75bcff),iceFog=new T.Color(0x368bcc);
function cavernLight(r){
 const section=hill.pass?.(r.z),k=section?.shade||0;
 skyLight.color.copy(daylight).lerp(caveLight,k);
 sun.color.copy(sunlight).lerp(caveSun,k);
 skyLight.intensity=mix(1.67,1.28,k);
 sun.intensity=mix(2.03,1.13,k);
 scene.fog.color.copy(mist).lerp(iceFog,k);
 scene.fog.density=mix(.00255,.0076,k);
}
