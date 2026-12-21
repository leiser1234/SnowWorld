'use strict';
const sled=group(scene), hull=group(sled);
const lacquer=new T.MeshPhongMaterial({color:0xf52a26,shininess:60,specular:0xffbbb0,side:T.DoubleSide});
const enamel=new T.MeshPhongMaterial({color:navy,specular:0x588cc2,shininess:44,side:T.DoubleSide});
const visor=new T.MeshPhongMaterial({color:0x0e3357,shininess:24,specular:0x87faff});
const metal=new T.MeshPhongMaterial({color:0x748dac,shininess:64});
function shell(){
 // Elliptical sections close at the nose and rear, open between the helmets.
 const stations=[[-1.57,.12,.39,.15,0],[-1.51,.31,.44,.28,0],[-1.32,.441,.485,.356,0],
 [-1.17,.476,.50,.37,.14],[-1.04,.49,.5,.38,.98],[-.81,.50,.51,.39,1.05],
 [.4,.49,.52,.41,1.02],[.75,.46,.543,.403,.97],[.93,.437,.554,.39,.45],
 [1.03,.435,.54,.38,0],[1.29,.409,.53,.34,0],[1.52,.329,.53,.266,0],
 [1.67,.194,.514,.165,0],[1.74,.058,.492,.061,0],[1.75,0,.49,0,0]];
 function skin(start,end,color,extra){
  const vertices=[],idx=[];
  for(let j=0;j<stations.length;j++){
   const [z,w,y,h,cut]=stations[j];
   for(let i=0;i<=32;i++){
    const a=cut+(tau-2*cut)*(start+(end-start)*i/32);
    vertices.push(sin(a)*(w+extra),y+cos(a)*(h+extra),z);
    const k=j*33+i;
    if(j&&i)idx.push(k-34,k-33,k-1,k-1,k-33,k);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(idx);geo.computeVertexNormals();
  const o=at(new T.Mesh(geo,color),hull);o.castShadow=o.receiveShadow=true;
 }
 skin(0,1,lacquer,0);skin(.30,.70,enamel,.004);
 const stripe=new T.MeshPhongMaterial({color:white,side:T.DoubleSide});
 skin(.264,.298,stripe,.006);skin(.702,.736,stripe,.006);
 skin(0,.024,enamel,.008);skin(.976,1,enamel,.008);
 ball(hull,navy,0,.44,-.02,.422,.196,1.32);
 for(const side of [-1,1]){
  for(const z of [-.95,1]){
   const arm=group(hull,side*.35,.075,z);
   box(arm,metal,0,0,0,.045,.135,.68);
   box(arm,navy,0,.085,0,.069,.076,.5);
   box(arm,metal,0,.031,.349,.045,.096,.135).rotation.x=-.51;
  }
  ball(hull,enamel,side*.422,.36,1,.103,.128,.517);
  ball(hull,enamel,side*.44,.364,-.89,.112,.117,.448);
 }
 ball(hull,lacquer,0,.46,-1.481,.306,.27,.112);
 banner(hull,'01',0,.475,-1.596,.342,.188,'#10284a');
 box(hull,red,0,.652,-1.557,.24,.033,.095);
}
shell();
const pushHandle=group(hull,0,.666,-1.333);
for(const side of [-1,1])box(pushHandle,metal,.211*side,.072,-.205,.039,.042,.46).rotation.x=.32;
box(pushHandle,navy,0,.146,-.426,.568,.066,.067);
const sideHandle=group(hull,.425,.60,.24);
box(sideHandle,metal,.205,.06,0,.434,.066,.073);
box(sideHandle,navy,.433,.06,0,.289,.076,.094);
const rake=group(hull,0,.23,-1.283);
for(let i=-4;i<=4;i++)box(rake,steel,i*.052,-.169,0,.041,.34,.055);
function limb(o,a,b){
 o.position.addVectors(a,b).multiplyScalar(.5);
 o.scale.y=a.distanceTo(b);
 o.quaternion.setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize());
}
const tray=group(sled),bows=group(tray);
ball(tray,enamel,0,.176,0,.294,.093,.695);
ball(tray,lacquer,0,.191,0,.306,.055,.68);
for(const k of [-1,1]){
 box(tray,metal,k*.215,.041,0,.033,.074,1.24);
 box(tray,navy,k*.214,.108,0,.064,.095,1.29);
 box(bows,metal,k*.215,.148,.725,.035,.064,.34).rotation.x=-.73;
 box(bows,red,k*.215,.229,.826,.061,.083,.20).rotation.x=-.54;
}
function athlete(index){
 const root=group(sled),coat=group(root), helmet=group(root);
 const accent=index?0xffbd1c:white;
 ball(coat,navy,0,.255,0,.226,.376,.164);
 ball(coat,red,0,.409,0,.269,.226,.185);
 ball(coat,white,0,.30,0,.237,.06,.181);
 ball(coat,navy,0,.551,0,.146,.106,.141);
 banner(coat,index?'02':'01',0,.435,-.187,.19,.116,'#10284a');
 ball(helmet,white,0,0,0,.193,.201,.204);
 ball(helmet,red,0,.018,0,.076,.192,.207);
 ball(helmet,navy,0,-.067,0,.195,.112,.207);
 ball(helmet,accent,0,-.011,0,.197,.039,.215);
 ball(helmet,visor,0,.008,.082,.198,.098,.169);
 ball(helmet,white,0,-.115,.126,.139,.056,.114);
 for(const side of [-1,1])ball(helmet,steel,side*.19,-.01,.011,.02,.046,.046);
 const limbs=[-1,1].map(sign=>({
  sign,thigh:tube(root,navy,0,0,0,.103,1), shin:tube(root,navy,0,0,0,.080,1),
  boot:ball(root,red,0,0,0,.091,.083,.168),sole:ball(root,yellow,0,0,0,.09,.043,.159),
  upper:tube(root,red,0,0,0,.084,1),lower:tube(root,white,0,0,0,.072,1),
  glove:ball(root,navy,0,0,0,.083,.075,.114)
 }));
 return (r,hide)=>{
  const c=r.crew[index], f=clamp((r.elapsed-(c.load??1e5))/.54,0,1),sit=f*f*(3-2*f);
  root.visible=!hide;
  const pace=r.phase==='ready'?0:1,angle=r.d*2.36+index*PI+.32*c.last;
  const bob=.067*pace*abs(sin(angle))*(1-sit);
  if(r.sport!==Slide.sports[0]){
   const luge=r.sport===Slide.sports[1],stroke=sin(angle)*pace;
   const pitch=luge?-.39-1.11*sit+.36*r.brake:1.21+.34*sit;
   const lift=luge?0:(1-sit)*(.46+bob)+.23*sin(PI*f);
   root.position.set(-.057*r.lean,.393+lift,luge?-.05:-.062-1.26*(1-sit));
   root.rotation.z=(r.lean*.16+r.steer*.085)*sit;
   coat.rotation.x=pitch;
   helmet.position.set(0,.711*cos(pitch)+.071,.718*sin(pitch));
   helmet.rotation.set(luge?-.29-.34*sit:.36+.20*sit,-r.steer*.21,0);
   for(const v of limbs){
    const k=v.sign,rate=k*stroke*(1-sit);
    const hip=new V(k*.107,0,0);
    const knee=new V(hip.x,luge?.052+.047*(1-sit):-.04-.18*(1-sit),luge?.405:-.404*sit+.17*rate);
    const foot=new V(k*.116,luge?-.034:-.116-.62*(1-sit)+.14*abs(rate),luge?.825:-.873*sit+.375*rate);
    const shoulder=new V(.217*k,.45*cos(pitch),.45*sin(pitch));
    const elbow=new V(.283*k,luge?.23*(1-sit):-.048-.196*(1-sit),.273*sin(pitch));
    const hand=new V(.28*k,luge?-.235*(1-sit):-.072-.55*(1-sit),.02);
    if(luge){
     hand.z+=.235*rate;hand.y-=.067*rate;elbow.z+=rate*.17;
    }else{
     hand.z+=.617*(1-sit);elbow.z+=.085*(1-sit);
    }
    limb(v.thigh,hip,knee);limb(v.shin,knee,foot);
    limb(v.upper,shoulder,elbow);limb(v.lower,elbow,hand);
    v.glove.position.copy(hand);v.boot.position.copy(foot);v.sole.position.copy(foot);
    v.sole.position.y+=luge?-.052:-.063;
    for(const part of [v.thigh,v.shin,v.boot,v.sole,v.upper,v.lower,v.glove])part.visible=true;
   }
   return;
  }
  root.position.set((index?0:.945)*(1-sit)-.08*r.lean*sit,.825-.35*sit+bob+.355*sin(f*PI),
    (index?-2.48:-.437)*(1-sit)+(index?-.735:.113)*sit);
  root.rotation.z=sit*(r.lean*.19+r.steer*.046+sin(r.elapsed*44)*r.impact*.16);
  const pitch=1.04+(index?.27:-.38)*sit-.28*r.impact-.27*r.brake*index;
  coat.rotation.x=pitch;
  const h=.68*cos(pitch),z=.64*sin(pitch);
  helmet.position.set(0,h+.118,z);
  helmet.rotation.set(index?.23+sit*.69:.13,-r.steer*.28,0);
  for(const v of limbs){
   const k=v.sign, swing=k*(pace?.435*sin(angle):.26);
   const hip=new V(.126*k,0,0);
   const knee=new V(hip.x,-.404+.38*sit,(.12+swing*.54)*(1-sit)+.36*sit);
   const foot=new V(hip.x,-.739+.16*max(0,-k*cos(angle))*pace+.574*sit,swing*(1-sit)+.698*sit);
   const shoulder=new V(.202*k,.45*cos(pitch),.45*sin(pitch));
   const elbow=new V(.265*k,.068+.07*k*sin(angle)*(1-sit),.491);
   const hand=new V(.209*k,-.026*(1-sit),.719);
   if(!index&&k>0){hand.set(.342,-.26-.17*pace*cos(angle),.19-swing);elbow.set(.322,-.022,.217-swing*.6)}
   if(!index)foot.y+=Slide.surface(Slide.at(r.d),.945+hip.x).h*(1-sit);
   limb(v.thigh,hip,knee);limb(v.shin,knee,foot);
   v.boot.position.copy(foot);v.sole.position.copy(foot);v.sole.position.y-=.056;
   for(const o of [v.thigh,v.shin,v.boot,v.sole])o.visible=sit<.88;
   if(!index&&k<0){hand.x=-.194;hand.y=-.166;hand.z=.678}
   limb(v.upper,shoulder,elbow);limb(v.lower,elbow,hand);v.glove.position.copy(hand);
   for(const o of [v.upper,v.lower,v.glove])o.visible=sit<.78;
  }
  (index?pushHandle:sideHandle).scale.setScalar(max(.001,1-sit));
 };
}
const crewPose=[athlete(0),athlete(1)];
// Sparse windblown flakes in a local volume. Keep the start house and gallery clear.
const drift=new Float32Array(390*3);
for(let j=0;j<drift.length;j++)drift[j]=random()*34-17;
const flakeGeo=new T.BufferGeometry();
flakeGeo.setAttribute('position',new T.BufferAttribute(drift.slice(),3));
const flurry=at(new T.Points(flakeGeo,new T.PointsMaterial({size:.046,color:white,transparent:true,opacity:.79,depthWrite:false})),scene);
const powder=group(sled);
for(let i=0;i<54;i++)ball(powder,white,0,0,0,.013,.013,.013);
const views=['Chase','Close','Pilot','Nose'];
function draw(r,view){
 const t=Slide.at(r.d),s=Slide.surface(t,r.q);
 const onBoard=r.crew.every(c=>c.load!==null&&r.elapsed-c.load>.53);
 const v=onBoard?view:0;
 frame(sled,r.d,s.l,s.h,s.roll);
 sled.rotateY(-Math.atan2(r.u,max(8,r.v))-.023*r.steer);
 rake.rotation.x=-1.34*(1-r.brake);
 const bob=r.sport===Slide.sports[0];
 hull.visible=bob;tray.visible=!bob;bows.visible=r.sport===Slide.sports[1];
 crewPose[0](r,v>1);crewPose[1](r,!bob||v>1);
 powder.visible=r.v>1&&r.scrub+r.impact+r.brake>.04;
 if(powder.visible)powder.children.forEach((o,i)=>{
  const f=(r.elapsed*2.25+i*.357)%1;
  const k=max(r.impact,r.scrub,r.brake);
  o.position.set((i%2?1:-1)*(.32+f*.47*sin(i*51)),f*(1-f)*(2+3*k),-1-f*3);
  o.scale.setScalar(.029*k*(1-f));
 });
 const back=(bob?[4.55,3,-.50,-1.81]:[3.55,2.25,-.45,-1.06])[v];
 const high=(bob?[1.82,1.34,1.117,.61]:[1.39,.98,.52,.29])[v];
 const head=Slide.at(r.d-back),a=Slide.surface(head,r.q);
 const roll=v>=2?s.roll*.71:s.roll*.31;
 const lastLoad=max(...r.crew.map(c=>c.load??1e5));
 const waiting=.5+.5*cos(PI*clamp((r.elapsed-lastLoad)/.97,0,1));
 const cam=Slide.at(r.d-back-2.42*waiting);
 const lateral=a.l-high*sin(a.roll)*(v>=2?1:.85)-.7*waiting;
 camera.position.copy(point(cam,lateral,a.h+high*cos(a.roll*(v>=2?1:.69))+.63*waiting));
 const lead=v===0?5.9-4.35*waiting:v===1?4.9:10;
 const goal=Slide.at(r.d+lead);
 const ahead=point(goal,v<2?s.l*.73:s.l*.58+r.u*.14,v>=2?.65+s.h*.79:.67+s.h*.82-.44*waiting);
 camera.up.set(sin(roll)*cos(t.yaw),cos(roll),sin(roll)*sin(t.yaw));
 camera.lookAt(ahead);
 camera.fov=(v===1?70:v>=2?75:61)+r.v*.246+max(0,1-camera.aspect)*25;
 camera.updateProjectionMatrix();
 sky.position.copy(camera.position);peaks.position.copy(camera.position);
 sun.target.position.copy(sled.position);sun.position.copy(sled.position).add(new V(-34,67,26));
 flurry.visible=r.d>12&&(r.d<Slide.gallery-24||r.d>Slide.gallery+24);
 if(flurry.visible){
  flurry.position.copy(sled.position);
  const pos=flakeGeo.attributes.position,clock=r.elapsed;
  for(let j=0;j<drift.length;j+=3){
   // Wrap world positions so nearby flakes pass the moving sled.
   const wrap=n=>n-34*Math.floor((n+17)/34);
   pos.setXYZ(j/3,wrap(drift[j]+clock*.5-t.x),wrap(drift[j+1]-clock*1.4-t.y),wrap(drift[j+2]-t.z));
  }
  pos.needsUpdate=true;
 }
 visibility(r.d);
 renderer.render(scene,camera);
}
function resize(){
 renderer.setPixelRatio(min(1.6,devicePixelRatio));
 renderer.setSize(innerWidth,innerHeight,false);
 camera.aspect=innerWidth/innerHeight;
}
addEventListener('resize',resize);resize();
