'use strict';
const craft={man:null,rolling:false,carrying:false,step:0,volume:0,radius:0,style:[0,0,0,0,0,0],
 choice:0,decorating:false,transfer:null,dig:0,fill:0};
const ballNames=['Base','Middle','Head'],ballSizes=[.78,.605,.472];
const items=['Sticks','Hat','Scarf','Carrot','Coal','Buttons'];
const rollModel=group(),rollShade=shade(scene,0,0,1,1);
ball(rollModel,snow,0,0,0,1,1,1);
for(let j=0;j<17;j++){
 let u=j*2.4,v=Math.acos(1-2*(j+.5)/17);
 ball(rollModel,j%2?0xe7f6ff:0xe1f2fa,.944*Math.cos(u)*Math.sin(v),.944*Math.cos(v),.944*Math.sin(u)*Math.sin(v),.122,.114,.12);
}
const volumeOf=r=>4*PI*r**3/3;
function nearMan(){return craft.man?dist(p.x-craft.man.x,p.z-craft.man.z):0}
function buildHints(){
 let c=craft;
 if(c.decorating)return [['L / R','Select'],['A','Fit / change'],['B','Remove'],['X','Finish']];
 if(c.transfer)return [['…','Stacking']];
 if(c.carrying)return [['A','Stack'],['B','Put down']];
 if(c.rolling)return [['A',c.step?'Lift':'Place base'],['B','Release snow']];
 return [['A','Start rolling'],['B',scoop?'Drop snow':'Shovel']];
}
function shovelSnow(){
 let [x,z]=front(1.44);
 x+=.54*Math.cos(yaw);z+=.54*Math.sin(yaw);
 if(blocked(x,z,.38)){toast('Aim for clear snow');return}
 if(scoop){
  const placed=stamp(x,z,.85,scoop*2/(PI*.85**2));
  scoop=Math.max(0,scoop-placed);if(scoop<.005)scoop=0;
  toast(scoop?'Pile full · Try another spot':'Snow dropped');
 }else{
  scoop=stamp(x,z,.85,-.49);
  if(scoop<.001)scoop=0;
  toast(scoop?'Scoop ready':'Find fresh snow');
 }
 craft.dig=.48;
 burst(x,floorAt(x,z),z,22);tone(130,.28,45);hints();
}
function startRoll(){
 if(scoop){toast('Drop the shovel load first');return}
 let [x,z]=front(.95);
 if(blocked(x,z,.17)){toast('Face a clear patch of snow');return}
 let amount=stamp(x,z,.31,-.095);
 if(amount<.001){toast('Move to fresh snow');return}
 Object.assign(craft,{rolling:true,volume:amount,radius:Math.cbrt(amount*3/(4*PI))});
 rollModel.position.set(x,floorAt(x,z)+craft.radius,z);
 tone(230,.14,420);hints();
}
function roll(dt,distance){
 const c=craft;
 if(!c.rolling||c.carrying||c.transfer)return;
 const q=rollModel.position;
 const [x,z]=front(.87+c.radius*.66);
 // Keep the ball in front of the mittens, even while changing direction.
 const dx=x-q.x,dz=z-q.z,length=dist(dx,dz);
 const d=Math.min(length,dt*7);
 if(length>.00001){
  const mx=dx*d/length,mz=dz*d/length;
  if(!blocked(q.x+mx,q.z+mz,c.radius*.77)){
   q.x+=mx;q.z+=mz;
   rollModel.rotateOnWorldAxis(new V(mz/d,0,-mx/d),d/c.radius);
   const need=volumeOf(ballSizes[c.step])-c.volume;
   if(distance>0&&need<=.00001)stamp(q.x,q.z,c.radius*.8,-.045*d,.25*d,-.09);
   if(distance>0&&need>.00001){
    // Integrate the cut along the ground. The stamp returns actual excavated volume.
    const width=.26+c.radius*.62;
    const area=.5*PI*width*width;
    const cut=Math.min(Math.min(distance,d)*.36/width,need/area);
    c.volume+=stamp(q.x,q.z,width,-cut,0,-.34);
    c.radius=Math.min(ballSizes[c.step],Math.cbrt(c.volume*3/(4*PI)));
    if(rand()<d*2)burst(q.x,floorAt(q.x,q.z)+.08,q.z,3);
   }
  }
 }
 q.y=floorAt(q.x,q.z)+c.radius*.93;
 const f=Math.min(1,c.volume/volumeOf(ballSizes[c.step]));
 if(f>=.995&&c.fill<.995){tone(575,.3,930);toast(c.step?'Ready to lift':'Ready to place')}
 c.fill=f;
}
function stack(){
 const c=craft,q=rollModel.position;
 if(c.step===0){
  let {x,z}=q;
  if(blocked(x,z,.9)||Math.abs(land(x,z-1)-land(x,z+1))>.26||Math.abs(land(x-1,z)-land(x+1,z))>.26){
   toast('Roll to a clear, flat spot');return;
  }
  const m=c.man=snowman(x,z);people.push(m);m.level=0;
  m.obj.rotation.y=-yaw;
  [...m.parts,...m.decor].forEach(o=>o.visible=false);
 }else if(nearMan()>3.3){toast('Carry it back to your snowman');return}
 c.transfer={from:q.clone(),t:0};hints();
}
function updateBuild(dt,distance){
 let c=craft;
 c.dig=Math.max(0,c.dig-dt);
 if(c.transfer){
  const m=c.man,f=c.transfer;
  f.t=Math.min(1,f.t+dt*2.15);
  const height=[.53,1.39,2.14][c.step];
  rollModel.position.lerpVectors(f.from,new V(m.x,m.obj.position.y+height,m.z),smooth(f.t));
  rollModel.position.y+=Math.sin(PI*f.t)*.41;
  if(f.t>=1){
   m.parts[c.step].visible=true;
   burst(m.x,m.obj.position.y+height,m.z,12);
   m.level=++c.step;
   Object.assign(c,{rolling:false,carrying:false,transfer:null,fill:0});
   tone(310+c.step*105,.21,780);
   if(c.step===3){
    expiry=0;c.decorating=true;c.choice=0;c.style.fill(0);refreshWorkshop();
   }else{
    // Give the next ball room to start.
    let [x,z]=front(-1.05);
    if(c.step===1&&!blocked(x,z)){p.x=x;p.z=z}
    toast('Next up · '+ballNames[c.step]);
   }
   hints();
  }
 }else if(c.carrying){
  let [x,z]=front(.9);
  rollModel.position.lerp(new V(x,p.y+1.33,z),1-Math.exp(-dt*15));
 }else roll(dt,distance);
}
function buildAction(k){
 let c=craft;
 if(c.transfer)return;
 if(c.decorating){
  if(k==='L'||k==='R')c.choice=(c.choice+(k==='L'?5:1))%6;
  if(k==='A'||k==='B')decorate(k==='B'?0:c.style[c.choice]%3+1);
  if(k==='X'){
   let missing=c.style.indexOf(0);
   if(missing>=0){c.choice=missing;toast('Add '+items[missing].toLowerCase()+' first')}
   else{
    c.man=null;c.step=0;c.decorating=false;built++;tone(580,.42,1120);
    toast('Snowman complete!');hints();
   }
  }
  refreshWorkshop();return;
 }
 if(k==='B'){
  if(!c.rolling){shovelSnow();return}
  if(c.carrying){c.carrying=false;hints();return}
  let {x,z}=rollModel.position;
  let radius=Math.max(.35,c.radius*1.5);
  stamp(x,z,radius,c.volume*2/(PI*radius**2));burst(x,floorAt(x,z),z);
  c.rolling=false;c.fill=0;hints();return;
 }
 if(k!=='A'&&k!=='X')return;
 if(!c.rolling){startRoll();return}
 if(c.fill<.995){toast('Keep rolling through fresh snow');return}
 if(c.step&&!c.carrying){c.carrying=true;tone(400,.2,570);hints();return}
 stack();
}
function decorate(style){
 const c=craft,i=c.choice,g=c.man.decor[i];
 c.style[i]=style;g.visible=style>0;
 if(!style)return;
 let j=style-1;
 if(i===0){
  g.scale.x=[1,.84,1.17][j];g.rotation.z=[0,.16,-.15][j];
 }
 if(i===1){
  g.children.forEach((o,k)=>o.material=mat(k===2?[red,gold,0xee6792][j]:[navy,teal,0x86324c][j]));
  g.children[1].scale.y=[.426,.26,.59][j];g.children[1].position.y=2.49+g.children[1].scale.y/2;
 }
 if(i===2)g.children.forEach((o,k)=>o.material=mat(k>=2?snow:[red,teal,gold][j]));
 if(i===3){let o=g.children[0];o.rotation.x=PI/2+[0,-.24,.18][j];o.scale.y=[.43,.57,.35][j]}
 if(i===4)g.children.slice(2).forEach((o,k)=>o.position.y=1.995+(k-2)**2*[.018,.004,-.01][j]);
 if(i===5)g.children.forEach(o=>o.material=mat([dark,red,0x129391][j]));
 tone(400+i*90,.17,710);
}
function refreshWorkshop(){
 const w=$('workshop'),c=craft;
 w.hidden=!c.decorating||mode!==1;
 if(w.hidden)return;
 w.replaceChildren();
 items.forEach((name,i)=>{
  let btn=document.createElement('button');
  btn.textContent=(c.style[i]?'✓ ':'')+name;
  btn.className=i===c.choice?'selected':'';
  btn.onclick=()=>{c.choice=i;buildAction('A')};w.append(btn);
 });
 let done=document.createElement('button');done.textContent='Finish';done.onclick=()=>buildAction('X');w.append(done);
}
function buildInfo(){
 let c=craft;
 if(c.decorating)return [items[c.choice]+'  ·  '+(c.style[c.choice]?'Style '+c.style[c.choice]+'/3':'Choose a style'),c.style.filter(Boolean).length/6];
 if(c.transfer)return ['Stacking the '+ballNames[c.step].toLowerCase(),c.transfer.t];
 if(c.carrying)return [nearMan()<=3.3?'Close enough to stack':'Return to base · '+Math.ceil(nearMan())+' m',1];
 if(c.rolling)return [ballNames[c.step]+'  ·  '+(c.fill>=.995?'Ready':'Walk to roll  '+Math.floor(100*c.fill)+'%'),c.fill];
 return [scoop?'Shovel loaded':'Roll the '+ballNames[c.step].toLowerCase()+'  ·  '+(c.step+1)+' of 3',c.step/3];
}
function craftPose(){
 const c=craft,building=mode===1;
 shovel.visible=building&&!c.rolling&&!c.decorating;
 rollModel.visible=building&&c.rolling;
 rollModel.scale.setScalar(c.radius);
 rollShade.visible=rollModel.visible&&!c.transfer;
 const q=rollModel.position;
 rollShade.position.set(q.x,floorAt(q.x,q.z)+.035,q.z);rollShade.scale.set(c.radius*3,1,c.radius*3);
 if(!building)return;
 if(c.decorating){player.visible=false;return}
 const dig=Math.sin(c.dig/.48*PI);
 if(shovel.visible){
  arms[1].rotation.x=.52-.29*dig;
  body.rotation.x=-.22*dig;
  // Local -Y points along the shaft and local -Z is the open face of the scoop.
  shovel.rotation.x=1.46-arms[1].rotation.x-body.rotation.x-.42*dig;
  shovel.rotation.y=-.22;
 }
 if(c.rolling){
  for(let arm of arms)arm.rotation.x=c.carrying||c.transfer?1.74:1.06;
  body.rotation.x=c.carrying?.105:-.19;
 }
}
function craftView(){
 const c=craft;
 if(mode!==1||!c.man){$('locator').hidden=true;return}
 const m=c.man;
 $('locator').hidden=c.decorating||nearMan()<3.3;
 if(!$('locator').hidden){
  const angle=Math.atan2(m.x-p.x,p.z-m.z)-yaw;
  $('locator').style.transform='rotate('+angle+'rad)';
 }
 if(!c.decorating)return;
 const d=Math.max(innerHeight<680?6.5:5.65,3.85/camera.aspect);
 const a=m.obj.rotation.y+.22;
 camera.position.set(m.x+Math.sin(a)*d,m.obj.position.y+1.9,m.z+Math.cos(a)*d);
 camera.lookAt(m.x,m.obj.position.y+1.21,m.z);
 camera.updateMatrixWorld();
}
