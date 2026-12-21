'use strict';
const p=player.position;
p.set(0,0,13);
const defaults={swap:false,invert:false,fast:false,trees:false,sound:true,seconds:120,steer:48,look:100,dead:14};
const baseline={'Left →':'a0+','Left ↓':'a1+','Right →':'a2+','Right ↓':'a3+',A:1,B:0,X:3,Y:2,L:4,R:5,Start:8,Restart:9,Previous:14,Next:15,LZ:6,RZ:7,R3:11,Up:12,Down:13};
function saved(key,base){
 try{return {...base,...JSON.parse(localStorage.getItem(key))}}catch{return {...base}}
}
const cfg=saved('pine.settings',defaults),binding=saved('pine.voyee',baseline);
// Retain custom button positions from the original Xbox-labelled tester.
try{
 if(!localStorage.getItem('pine.voyee')&&localStorage.getItem('pine.pad')){
  const old=saved('pine.pad',{...baseline,A:0,B:1,X:2,Y:3});
  Object.assign(binding,old,{A:old.B,B:old.A,X:old.Y,Y:old.X});
 }
}catch{}
// Older profiles used Start on #9 and had no separate ski restart binding.
if(binding.Start===9&&binding.Restart===9){
 const other=Object.keys(binding).find(k=>binding[k]===8);
 if(other)binding[other]=3;
 binding.Start=8;
}
const skiRestart=SnowRemote.reader(()=>binding.Restart);
function save(){
 try{localStorage.setItem('pine.settings',JSON.stringify(cfg));localStorage.setItem('pine.voyee',JSON.stringify(binding))}catch{}
}
const sliders=[
 ['seconds','Snow recovery',15,600,5,' s'],['steer','Sled steering',0,100,1,'%'],
 ['look','Look sensitivity',25,200,5,'%'],['dead','Stick dead zone',0,35,1,'%']
];
for(let [k,name,min,max,inc] of sliders){
 $('sliders').insertAdjacentHTML('beforeend','<label for="'+k+'">'+name+'<output id="'+k+'Value"></output></label><input type="range" id="'+k+'" min="'+min+'" max="'+max+'" step="'+inc+'">');
}
function settings(){
 for(let k in defaults){
  if(typeof defaults[k]==='boolean')$(k).checked=cfg[k];
  else $(k).value=cfg[k];
 }
 for(let [k,,,,,unit] of sliders)$(k+'Value').value=cfg[k]+unit;
 $('weather').firstElementChild.nextElementSibling.textContent=cfg.fast?'10×':'1×';
 $('weather').classList.toggle('active',cfg.fast);
 save();
}
for(let k in defaults)$(k).oninput=()=>{cfg[k]=typeof defaults[k]==='boolean'?$(k).checked:+$(k).value;settings()};
$('reset').onclick=()=>{Object.assign(cfg,defaults);settings()};
$('weather').onclick=()=>{cfg.fast=!cfg.fast;settings();toast(cfg.fast?'10× snowfall':'Normal snowfall')};
settings();
const panel=$('panel'),keys=new Set(),padKeys=new Set(),axes=[0,0,0,0];
let tab='',listen='',pad=null,lastDevice='',padUI=false,drag=null,armed=false;
let restAxes=[];
const isAxis=k=>typeof baseline[k]==='string';
function bindings(){
 $('bindings').replaceChildren();
 for(let k in baseline){
  let btn=document.createElement('button'),b=document.createElement('b');
  b.textContent=listen===k?'…':isAxis(k)?binding[k].replace('a','Axis '):'B'+binding[k];
  btn.textContent=k;btn.append(b);btn.classList.toggle('listen',listen===k);
  btn.onclick=()=>{listen=listen===k?'':k;armed=false;bindings()};
  $('bindings').append(btn);
 }
}
$('standard').onclick=()=>{Object.assign(binding,baseline);listen='';bindings();save()};
function menu(name){
 if(panel.open){panel.close();listen='';tab='';return}
 keys.clear();drag=null;tab=name;
 panel.querySelector('h2').textContent={mapping:'Gamepad test',options:'Settings',guide:'How to play'}[name];
 for(let section of panel.querySelectorAll('section'))section.hidden=section.id!==name;
 bindings();panel.showModal();
}
$('controller').onclick=()=>menu('mapping');$('settings').onclick=()=>menu('options');
$('help').onclick=()=>menu('guide');$('close').onclick=()=>menu();
panel.oncancel=e=>{e.preventDefault();menu()};
panel.onclick=e=>{if(e.target===panel&&!e.target.matches(':hover'))menu()};
function poll(){
 let all=Array.from(navigator.getGamepads?.()||[]).filter(Boolean);
 pad=all.find(g=>g.buttons.some(b=>b.pressed))||all.find(g=>g.id===lastDevice)||all[0];
 const retry=skiRestart(pad||null,performance.now(),mode===4&&!panel.open);
 if(retry.fire)summit();
 $('controller').classList.toggle('connected',!!pad);
 if(tab==='mapping'){
  $('padName').textContent=pad?pad.id+' · '+(pad.mapping||'raw'):'Press a button on the gamepad to connect.';
  $('live').innerHTML=pad?'Axes &nbsp; '+pad.axes.map((v,i)=>i+': '+v.toFixed(2)).join(' · ')+'<br>Buttons &nbsp; '+pad.buttons.map((v,i)=>v.pressed||v.value>.1?'<b>'+i+' ('+v.value.toFixed(2)+')</b>':i).join(' '):'Waiting for browser input…';
 }
 if(tab==='mapping'){
  for(let i=0;i<2;i++){
   const o=$(i?'rstick':'lstick');
   o.style.setProperty('--x',(pad?axes[2*i]*27:0)+'px');
   o.style.setProperty('--y',(pad?axes[2*i+1]*27:0)+'px');
   o.nextElementSibling.textContent=(i?'Right':'Left')+' · '+(i===Number(cfg.swap)?'Move':'Look');
  }
 }
 if(!pad){padKeys.clear();axes.fill(0);if(lastDevice){padUI=false;hints()}lastDevice='';return}
 lastDevice=pad.id;
 let pressed=pad.buttons.findIndex(b=>b.pressed);
 if(listen){
  const axis=isAxis(listen);
  if(!armed){
   armed=axis||pressed<0;
   if(armed)restAxes=pad.axes.slice();
  }
  else{
   const i=axis?pad.axes.findIndex((v,index)=>Math.abs(v)>.72&&Math.abs(v-restAxes[index])>.58):pressed;
   if(i>=0){
    const value=axis?'a'+i+(pad.axes[i]>0?'+':'-'):i;
    const other=Object.keys(binding).find(k=>k!==listen&&(axis?isAxis(k)&&binding[k].slice(0,-1)===value.slice(0,-1):binding[k]===value));
    if(other)binding[other]=binding[listen];
    binding[listen]=value;listen='';save();bindings();
   }
  }
 }
 Object.keys(baseline).slice(0,4).forEach((k,j)=>{
  let a=binding[k],v=(pad.axes[Number(a.slice(1,-1))]||0)*(a.endsWith('-')?-1:1),d=cfg.dead/100;
  axes[j]=Math.sign(v)*Math.max(0,(Math.abs(v)-d)/(1-d));
 });
 if((pressed>=0||axes.some(v=>Math.abs(v)>.1))&&!padUI){padUI=true;hints()}
 for(let k in binding)if(!isAxis(k)){
  if(pad.buttons[binding[k]]?.pressed){
   if(!padKeys.has(k)){
    padKeys.add(k);
    if((k==='Start'||mode===4&&!skiProfile.classic&&k==='X')&&tab!=='mapping')menu('options');
    else if(panel.open){if(tab!=='mapping'&&k==='B')menu()}
    else if(k!=='Restart'&&(mode!==4||k!=='X')){
     const legacy=mode===4&&!skiState.done&&skiProfile.classic;
     action(legacy?({L:'B',Y:'L',B:'Y'}[k]||k):k);
    }
   }
  }else padKeys.delete(k);
 }
}
const actions={Space:'A',KeyB:'B',KeyQ:'Previous',Tab:'Next'};
const skiKeys={Space:'LZ',KeyZ:'LZ',KeyK:'A',KeyB:'A',KeyT:'Restart',KeyY:'L',KeyC:'R3',KeyL:'B',KeyA:'left',KeyD:'right'};
const down=(k,key)=>padKeys.has(k)||keys.has(key);
window.addEventListener('keydown',e=>{
 if(panel.open||e.ctrlKey||e.metaKey||e.altKey)return;
 if(!/^(Shift(Left|Right)|Key[WASDBETQLRGHFZXCYK]|Digit[1-5]|Arrow(Left|Right|Up|Down)|Space|Escape|Tab)$/.test(e.code))return;
 e.preventDefault();
 if(e.repeat)return;
 keys.add(e.code);
 if(padUI){padUI=false;hints()}
 let page={Escape:'options',KeyG:'mapping',KeyH:'guide'}[e.code];
 if(page)menu(page);
 else if(e.code==='KeyF')$('weather').click();
 else if(/^Digit[1-5]$/.test(e.code))select(+e.code[5]-1);
 else if(mode===4){
  if(e.code==='Space'&&skiState.done)action('B');
  else if(skiKeys[e.code])action(skiKeys[e.code]);
 }else if((mode===2&&e.code==='KeyT')||(mode===1&&e.code==='KeyE'))action('X');
 else if(actions[e.code])action(actions[e.code]);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();drag=null});
$('world').onpointerdown=e=>{drag=[e.clientX,e.clientY];$('world').setPointerCapture(e.pointerId)};
$('world').onpointermove=e=>{
 if(!drag||panel.open||mode===1&&craft.decorating)return;
 look((e.clientX-drag[0])*.004,(e.clientY-drag[1])*.004);drag=[e.clientX,e.clientY];
};
$('world').onlostpointercapture=()=>drag=null;
let sound;
function unlock(){
 if(!window.AudioContext||!cfg.sound)return;
 sound??=new AudioContext();
 if(sound.state==='suspended')sound.resume();
}
window.addEventListener('pointerdown',unlock);window.addEventListener('keydown',e=>{if(e.code!=='Escape')unlock()});
function tone(hz,duration=.12,to=hz){
 if(!sound||!cfg.sound)return;
 let osc=sound.createOscillator(),gain=sound.createGain(),t=sound.currentTime;
 osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
 gain.gain.setValueAtTime(.056,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
 osc.connect(gain).connect(sound.destination);osc.start();osc.stop(t+duration);
}
let yaw=0,pitch=-.15,mode=0,time=0,expiry=0,hits=0,caught=0,built=0,
 size=1,power=0,scoop=0,walk=0,foot=1,stepDist=0,swing=0,throwWait=0;
let riding=false,finished=false,speed=0,heading=PI,peak=0,runTime=0,drift=0;
const people=[],shots=[],buttons=[...$('modes').children];
const front=(distance)=>[p.x+Math.sin(yaw)*distance,p.z-Math.cos(yaw)*distance];
function toast(msg){$('notice').textContent=msg;expiry=time+1.85}
function look(dx,dy){
 yaw+=dx*cfg.look/100;
 pitch=clamp(pitch-dy*cfg.look/100*(cfg.invert?-1:1),-.96,.68);
}
$('torsten').addEventListener('change',hints);
function hints(){
 let info=[
  [['A','Throw'],['B','Bigger'],['L','Trajectory'],['R','Power']],
  buildHints(),
  [[riding?'B':'A',riding?'Brake':'Push off'],['X','Back to top']],
  [['B','Hold mouth open']],skiHints()
 ][mode];
 const map=mode===4?{B:skiState.done?'Space':'L',Y:'Shift',L:'Y',Restart:'T',LZ:'Z',RZ:'X'}:{A:'Space',X:mode===2?'T':'E'};
 $('gearButton').textContent=padUI?'A':'K';
 $('courseButton').textContent=padUI?'R3':'C';
 if(mode!==4&&!(mode===1&&craft.decorating))info.push([padUI?'◀ ▶':'1–5','Switch']);
 if(mode===4&&padUI){
  if(skiProfile.classic&&!skiState.done)info=info.map(([k,v])=>[({B:'L',Y:'B',L:'Y'}[k]||k),v]);
  info.push([skiProfile.classic?'−':'X','Pause'],['▲ ▼','Switch']);
 }
 $('controls').innerHTML=info.map(([k,v])=>'<span><kbd>'+(padUI?(k==='Restart'?'Hold #'+binding.Restart:k):map[k]||k)+'</kbd>'+v+'</span>').join('');
}
function topOfHill(){
 expiry=0;p.set(-16,0,-62);yaw=heading=PI;pitch=-.44;
 speed=drift=peak=runTime=trackGrip=0;finished=riding=false;
 p.y=floorAt(p.x,p.z);hints();
}
function select(n){
 expiry=0;
 if(mode===1&&n!==1){
  craft.dig=0;
  craft.saved={x:p.x,z:p.z,yaw,pitch};
 }
 if(mode===4&&n!==4){
  if(!skiState.done){p.set(0,0,13);yaw=0}
  pitch=-.15;speed=0;
 }
 if(n===2)topOfHill();
 else if(mode===2){riding=false;speed=0;pitch=-.15}
 const previous=mode;
 mode=n;power=0;
 if(n===4)summit();
 if(n===1&&previous!==1&&(craft.man||craft.rolling)&&craft.saved){
  let a=craft.saved;p.set(a.x,0,a.z);yaw=a.yaw;pitch=a.pitch;
 }
 refreshWorkshop();
 buttons.forEach((b,i)=>{b.classList.toggle('active',i===mode);b.setAttribute('aria-pressed',i===mode)});
 $('aim').hidden=mode!==0;hints();
}
buttons.forEach((b,i)=>b.onclick=()=>select(i));
$('home').onclick=()=>{menu();select(0);p.set(0,0,13);yaw=0;pitch=-.15};
function blocked(x,z,r=.34){
 return Math.abs(x)>34||z< -72||z>64||solids.some(o=>(o.x-x)**2+(o.z-z)**2<(o.r+r)**2);
}
function takeSnow(r,h){
 let [x,z]=front(.58);
 if(stamp(x,z,r,-h)<.001){toast('Move to fresh snow');return false}
 burst(x,floorAt(x,z),z);tone(180,.13,73);return true;
}
function action(k){
 if(k==='Up'||k==='Down'){select((mode+(k==='Down'?1:4))%5);return}
 if(mode===4){
  skiAction(k);return;
 }
 if(k==='Previous'||k==='Next'){select((mode+(k==='Next'?1:4))%5);return}
 if(mode===0){
  if(k==='B'){
   if(size===4)toast('Maximum size');
   else if(takeSnow(.42,.13))size++;
  }
  if(k==='A'&&throwWait<=0){
   if(size===1&&!takeSnow(.31,.075))return;
   const {origin,v,r}=launch();
   shots.push({o:ball(scene,snow,...origin.toArray(),r,r,r),v,r});
   swing=.38;throwWait=.42;size=1;power=0;tone(310,.21,76);
  }
 }else if(mode===1){buildAction(k)
 }else if(mode===2){
  if(k==='X')topOfHill();
  if(k==='A'&&!riding){
   if(finished)topOfHill();
   riding=true;speed=3.4;tone(190,.22,360);
  }
  hints();
 }
}
select(0);
// The preview and each thrown ball share a launch state and ballistic step.
function launch(){
 const angle=clamp(pitch+.468,-.45,1.17),s=(16.35+power*9)/(1+.15*(size-1));
 const v=new V(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),-Math.cos(yaw)*Math.cos(angle)).multiplyScalar(s);
 return {origin:p.clone().add(new V(0,1.44,0)),v,r:.114*size**.76};
}
function fly(q,v,dt){
 q.addScaledVector(v,dt);q.y-=4.905*dt*dt;v.y-=9.81*dt;
}
function impact(q,r){
 const contact=snowContact(q,r);if(contact)return contact;
 for(let t of targets){
  let d=dist(q.x-t.x,q.y-t.y);
  if(d<=t.r+r&&Math.abs(q.z-t.z-.13)<r+.15)return {target:t,points:d<t.r*.21?3:1};
 }
 if(q.y-r<floorAt(q.x,q.z)||Math.abs(q.x)>46||Math.abs(q.z)>81)return -1;
 return 0;
}
const guideDots=Array.from({length:72},(_,i)=>{
 let r=i%3===0?.079:.045;
 return ball(scene,new T.MeshBasicMaterial({color:i%3===0?0xff902e:0x007993}),0,0,0,r,r,r);
});
function preview(){
 for(let o of guideDots)o.visible=false;
 if(mode!==0)return;
 let {origin:q,v,r}=launch(),show=down('L','KeyL'),i=0;
 if(show)for(let j=1;j<520;j++){
  fly(q,v,1/120);
  let hit=impact(q,r);
  if(j%8===0||hit){
   let o=guideDots[i++];o.position.copy(q);o.visible=true;
   o.scale.setScalar(hit?.145:j%24===0?.079:.052);
  }
  if(hit)break;
 }
 // A sight at the distance of the central target.
 ({origin:q,v}=launch());
 fly(q,v,15/Math.max(1,dist(v.x,v.z)));
 q.project(camera);
 $('aim').style.left=50*(1+q.x)+'%';$('aim').style.top=50*(1-q.y)+'%';
 $('aim').hidden=show||q.z>1;
}
function projectiles(dt){
 throwWait-=dt;swing=Math.max(0,swing-dt);
 if(mode===0&&down('R','KeyR'))power=Math.min(1,power+dt*.78);
 for(let i=shots.length-1;i>=0;i--){
  let {o,v,r}=shots[i],q=o.position;
  fly(q,v,dt);
  const hit=impact(q,r);
  if(hit){
   if(hit.target){
    hits++;toast(hit.points===3?'Bullseye!':'Target hit!');tone(hit.points===3?840:520,.41,1120);
    deposit(q.x,q.y,hit.target.z+.21,r,true);
   }else if(hit.man){
    hitMan(hit,q,r,v);tone(145,.16,60);
   }else{
    stamp(q.x,q.z,r*1.7,.035);deposit(q.x,q.y,q.z,r);tone(125,.16,54);
   }
   burst(q.x,q.y,q.z,hit.man?4:22);scene.remove(o);shots.splice(i,1);
  }
 }
}
const marker=new T.Mesh(new T.RingGeometry(.74,.79,64).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x149bb7,side:T.DoubleSide,transparent:true,opacity:.77}));
scene.add(marker);
const crystals=[];
for(let i=0;i<9;i++){
 let o=group(),ring=marker.clone();scene.add(ring);
 for(let k=0;k<6;k++){
  let g=group(o);g.rotation.z=k*PI/3;
  box(g,0x42c2f5,0,.144,0,.042,.295,.042);
  for(let s of [-1,1])box(g,snow,s*.042,.197,0,.035,.137,.035).rotation.z=-s*.68;
 }
 let halo=new T.Sprite(new T.SpriteMaterial({map:disc,color:0xffffff,transparent:true,opacity:.79,depthWrite:false}));
 halo.scale.setScalar(1.15);o.add(halo);
 crystals.push({o,ring,x:0,z:0,y:0,age:0});
}
function mouthOpen(){return mode===3&&down('B','KeyB')}
function catching(dt){
 for(let c of crystals){
  const {o,ring}=c;o.visible=ring.visible=mode===3;
  if(mode!==3){c.age=0;continue}
  if(!c.age||c.y<-.1||dist(c.x-p.x,c.z-p.z)>13){
   let i=crystals.indexOf(c),angle=yaw+(rand()-.5)*2.12,r=i===0?1.25:2.1+rand()*6.7;
   c.x=p.x+Math.sin(angle)*r;c.z=p.z-Math.cos(angle)*r;c.y=i===0?3.44:3.2+i*.72;
   c.age=.01;
  }
  c.age+=dt;c.y-=dt*.91;
  let x=c.x+.26*Math.sin(c.age),y=floorAt(x,c.z);
  o.position.set(x,y+c.y,c.z);o.quaternion.copy(camera.quaternion);o.rotateZ(time*.68);
  ring.position.set(x,y+.06,c.z);
  let close=dist(x-p.x,c.z-p.z)<.92;
  if(close&&mouthOpen()&&Math.abs(y+c.y-p.y-1.91)<.39){
   caught++;burst(x,y+c.y,c.z,14);tone(660,.26,1360);toast('Caught one!');c.age=0;
  }
 }
}
function walking(dt,x,z){
 const a=Math.sin(yaw),b=Math.cos(yaw),s=(mode===1&&craft.rolling?2.85:4.55)*dt/Math.max(1,dist(x,z));
 let dx=(x*b+z*a)*s,dz=(x*a-z*b)*s;
 if(mode===1&&craft.rolling&&!craft.carrying){
  const q=rollModel.position,r=craft.radius*.77;
  if(blocked(q.x+dx,q.z,r))dx=0;
  if(blocked(q.x+dx,q.z+dz,r))dz=0;
 }
 if(blocked(p.x+dx,p.z))dx=0;
 p.x+=dx;
 if(blocked(p.x,p.z+dz))dz=0;
 p.z+=dz;
 let distance=dist(dx,dz);
 stepDist+=distance;walk+=distance*4.96;
 if(stepDist>.632){
  stepDist=0;foot*=-1;
  let fx=p.x+foot*b*.169,fz=p.z+foot*a*.169;
  stamp(fx,fz,.235,-.084,.28,-.16);
  stamp(fx+a*.11,fz-b*.11,.191,-.047,.22,-.16);
  burst(fx,p.y+.066,fz,3);tone(94,.083,43);
 }
 return distance/dt;
}
// Integrate downhill gravity along the tangent. Runner drag decreases on packed snow.
function slide(dt,steer){
 if(!riding)return;
 let dx=Math.sin(heading),dz=-Math.cos(heading);
 const slope=(land(p.x-dx*.25,p.z-dz*.25)-land(p.x+dx*.25,p.z+dz*.25))*2;
 let packed=0;
 for(let s of [-.39,.39])packed+=sample(p.x+dx*.36+dz*s,p.z+dz*.36-dx*s,pack)*.5;
 trackGrip=mix(trackGrip,packed,dt*5);
 const grade=1/Math.sqrt(1+slope*slope);
 runTime+=dt;
 drift+=((Math.random()-.5)*.64*Math.sqrt(dt)-drift*3.5*dt);
 const turns=steer*cfg.steer*.019*clamp(speed/6,.25,1)/(1+speed*.032);
 const wander=drift*.075*(1-packed*.72)+Math.sin(p.z*1.3)*.015;
 heading=clamp(heading+(turns+wander+(PI-heading)*.36)*dt,PI-.9,PI+.9);
 const drag=1.62*(1-.32*packed)+.0047*speed*speed+Math.abs(turns)*.89+(down('B','KeyB')?7.9:0);
 speed=clamp(speed+dt*(9.81*slope-drag)*grade,0,24);peak=Math.max(peak,speed);
 let d=speed*dt*grade,nx=p.x+dx*d,nz=p.z+dz*d;
 if(speed>.05)riderImpact(nx,nz,dx,dz,speed,true);
 if(blocked(nx,nz,.52)||speed<=.05){
  finished=true;riding=false;speed=0;
  toast('Run complete · '+(peak*3.6).toFixed(1)+' km/h peak');hints();return;
 }
 p.x=nx;p.z=nz;
 for(let s of [-.39,.39])stamp(p.x+dz*s,p.z-dx*s,.226,-.37*d,2.35*d,-.145);
 if(rand()<d*1.75)burst(p.x-dx*.66,p.y+.14,p.z-dz*.66,4);
 // Let the camera follow turns unless the rider is looking around.
 if(!draggingView)yaw=mix(yaw,heading,1-Math.exp(-dt*2.6));
}
let draggingView=false,moving=0,shoulder=0,trackGrip=0;
function tick(dt){
 time+=dt;
 shoulder=mix(shoulder,mode===0&&down('L','KeyL')?1:0,1-Math.exp(-dt*12));
 const axis=cfg.swap?2:0,cam=2-axis;
 let x=axes[axis]+keys.has('KeyD')-keys.has('KeyA'),z=-axes[axis+1]+keys.has('KeyW')-keys.has('KeyS');
 const ax=axes[cam]+keys.has('ArrowRight')-keys.has('ArrowLeft'),ay=axes[cam+1]+keys.has('ArrowDown')-keys.has('ArrowUp');
 draggingView=drag||ax||ay;
 if(mode!==1||!craft.decorating)look(ax*dt*2.34,ay*dt*1.28);
 if(mode===2){slide(dt,clamp(x,-1,1));moving=0}
 else if(mode===4){skiStep(dt,clamp(x,-1,1));moving=0}
 else moving=mode===1&&(craft.decorating||craft.transfer)?0:walking(dt,x,z);
 if(mode===1)updateBuild(dt,moving*dt);
 p.y=floorAt(p.x,p.z)+(mode===4?skiState.air:0);
 projectiles(dt);catching(dt);updateImpacts(dt);runYeti(dt);
 snowfall(dt*(cfg.fast?10:1),cfg.seconds);
}
function pose(){
 const on=mode===2,catchingNow=mode===3;
 body.rotation.z=0;contact.position.y=.055;for(let arm of arms)arm.rotation.z=0;
 const stride=moving?Math.sin(walk):0;
 player.rotation.order='YXZ';player.rotation.z=0;
 player.rotation.y=-(on?heading:yaw);
 let a=Math.sin(heading),b=-Math.cos(heading);
 player.rotation.x=on?Math.atan((land(p.x+a,p.z+b)-land(p.x-a,p.z-b))*.5):0;
 sled.visible=on;contact.scale.z=on?2.7:1.12;
 body.position.y=on?-.167:.021+.042*Math.abs(stride)+.012*Math.sin(time*3);
 body.rotation.x=on?.11:catchingNow?0:-.024*moving;
 body.rotation.y=catchingNow?PI:0;
 shovel.visible=mode===1;
 loadOfSnow.visible=!!scoop;
 head.rotation.x=catchingNow?.80:clamp(pitch,-.38,.28);
 const open=mouthOpen();
 mouth.scale.set(open?.108:.073,open?.082:.015,open?.044:.021);
 tongue.visible=open;
 feet.forEach((o,i)=>o.rotation.x=on?1.42:(i?-1:1)*stride*.73);
 arms.forEach((o,i)=>o.rotation.x=on?.89:catchingNow?.46:i&&mode===0?.86+Math.sin(swing/.38*PI)*1.69:(i?1:-1)*stride*.52);
 held.visible=mode===0&&swing<.1;held.scale.setScalar(.134*size**.76);
 marker.visible=mode===1&&!craft.rolling&&!craft.decorating;
 if(marker.visible){let [x,z]=front(1.44);x+=.54*Math.cos(yaw);z+=.54*Math.sin(yaw);marker.position.set(x,floorAt(x,z)+.049,z)}
 skiPose();craftPose();
}
function view(){
 const a=Math.sin(yaw),b=Math.cos(yaw);
 const angle=mode===3?clamp(pitch-.14,-.64,-.17):mode===4?skiCameraPitch():
  pitch+(mode===1?-.18:0)+(mode===2&&(riding||finished)?.30*smooth((p.z+49)/44):0);
 // Keep the rider in the lower third, even as the hill levels out.
 const d=mode===4?7.5:mode===2?7.8:innerHeight<670?7.25:6.58;
 let range=d;
 for(let {x,z,h,r} of occluders){
  let along=(z-p.z)*b-(x-p.x)*a;
  if(along<0||along>d+r||land(x,z)+h<p.y+1.5)continue;
  let side=(x-p.x)*b+(z-p.z)*a;
  if(Math.abs(side)<r)range=Math.min(range,Math.max(.42,(along-Math.sqrt(r*r-side*side)-.24)/Math.cos(angle)));
 }
 for(let k=.5;k<=range;k+=.25){
  let x=p.x-a*k*Math.cos(angle),z=p.z+b*k*Math.cos(angle);
  if(floorAt(x,z)>p.y+1.67-k*Math.sin(angle)){range=k-.24;break}
 }
 // Offset the view when building, so the player's hat doesn't hide the work.
 player.visible=range>1.18&&!(mode===1&&craft.decorating);
 const offset=(mode===1?2.96:shoulder*3.25)*Math.min(1,range/6.5);
 const pan=mode===1?Math.atan2(offset,range+1.6):Math.atan2(offset,range+10);
 camera.position.set(p.x-a*range*Math.cos(angle)+b*offset,p.y+1.98-range*Math.sin(angle),p.z+b*range*Math.cos(angle)+a*offset);
 camera.position.y=Math.max(camera.position.y,floorAt(camera.position.x,camera.position.z)+.31);
 camera.rotation.set(angle,-yaw+pan,0,'YXZ');camera.updateMatrixWorld();
 craftView();clearSkiView();checkYetiView();preview();
}
function hud(){
 mountainHud();
 if(time>expiry)$('notice').textContent='';
 const stats=[
  [hits?hits+' hit'+(hits===1?'':'s'):'',size>1?'Size '+size+'/4':'',power?'Power '+Math.round(power*100)+'%':''].filter(Boolean).join('   ·   '),
  built?built+' built':'',riding?(speed*3.6).toFixed(1)+' km/h'+(trackGrip>.25?' · Packed trail':''):finished?'Peak '+(peak*3.6).toFixed(1)+' km/h':'Summit · Ready',caught+' caught',
  (speed*3.6).toFixed(1)+' km/h  ·  '+skiState.elapsed.toFixed(1)+' s'
 ][mode];
 $('task').hidden=mode!==1&&mode!==4;
 if(!$('task').hidden){
  const [title,v]=mode===1?buildInfo():skiInfo();
  if($('objective').textContent!==title)$('objective').textContent=title;
  $('task').querySelector('i').style.width=(v*100)+'%';
 }
 if($('stats').textContent!==stats)$('stats').textContent=stats;
 let place=mode===4&&p.z<ridgeZ?'Hacksaw Ridge':p.z< -19&&p.x<0?'Pine Ridge':'Pine Hollow';
 if($('place').textContent!==place)$('place').textContent=place;
}
let last=performance.now(),debt=0;
function draw(dt){
 settleDeposits();updateGround();pose();view();hud();ambience(dt,time,cfg.fast);renderer.render(scene,camera);
}
function frame(now){
 const dt=clamp((now-last)/1000,0,.12);last=now;
 poll();
 if(!panel.open&&!document.hidden){
  debt+=dt;
  while(debt>=1/120){tick(1/120);debt-=1/120}
  draw(dt);
 }
 requestAnimationFrame(frame);
}
draw(0);requestAnimationFrame(frame);
