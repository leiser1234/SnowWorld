'use strict';
const storage='snowworld.wingsuit.1.';
function read(k,defaults){
 try{return JSON.parse(localStorage.getItem(storage+k))??defaults}catch{return defaults}
}
function save(k,value){try{localStorage.setItem(storage+k,JSON.stringify(value))}catch{}}
const prefs={ridge:true,pair:false,mode:0,start:0,audio:true,rumble:true,...read('settings',{})};
setMountain(prefs.ridge);
const records=read('records',{}),session={};
const modes=['Free flight','Gate run','Proximity','Precision'];
const pilotsNames=['Red','Blue'];
const brief=[
 'Trace the peaks, skim the ice and land in the heart of the village.',
 'Fly the ten orange rings. Reach the village quickly and land to finish.',
 'Stay close to rock, snow and trees to multiply your score. Land to bank it.',
 'Aim for the village bullseye. Finish with level wings and a soft flare.'
];
const keys=new Set(),taps=new Set(),slots=[null,null],pads=[null,null],old=[[],[]],edges=[[],[]];
const retry=[SnowRemote.reader(()=>9),SnowRemote.reader(()=>9)];
const rows=['area','players','mode','start'],panel=$('dialog');
let state='menu',before='menu',runners=[],panes=[],focus=0,counter=0,debt=0,last=0,elapsed=0,replayTime=0,angle=0,delay=0;
let audio,volume,filter;
function windOn(){
 if(!prefs.audio)return;
 try{
  if(!audio){
   audio=new AudioContext();volume=audio.createGain();volume.gain.value=0;
   const noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
   const data=noise.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   const wind=audio.createBufferSource();wind.buffer=noise;wind.loop=true;
   filter=audio.createBiquadFilter();filter.type='lowpass';
   wind.connect(filter).connect(volume).connect(audio.destination);wind.start();
  }
  audio.resume().catch(()=>{});
 }catch{}
}
function sound(){
 if(!volume)return;
 const loud=state==='flying'&&prefs.audio;
 let v=0,snap=0;
 if(loud)for(const r of runners)if(!r.result){
  v=max(v,hypot(r.v,r.sink));if(r.phase==='opening')snap=max(snap,sin(PI*r.opening));
 }
 volume.gain.setTargetAtTime(min(.27,v*.003+snap*.16),audio.currentTime,.14);
 filter.frequency.setTargetAtTime(290+v*15+snap*2200,audio.currentTime,.09);
}
function deployment(i){
 if(!prefs.rumble)return;
 const pad=pads[i],actuator=pad?.vibrationActuator||pad?.hapticActuators?.[0];
 try{
  const result=actuator?.playEffect?actuator.playEffect('dual-rumble',{duration:1500,startDelay:0,strongMagnitude:.86,weakMagnitude:.62}):actuator?.pulse?.(.8,1500);
  result?.catch(()=>{});
 }catch{}
}
for(const id of ['rumble','audio']){
 $(id).checked=prefs[id];
 $(id).onchange=()=>{prefs[id]=$(id).checked;save('settings',prefs);if(prefs.audio)windOn();sound()};
}
const recordKey=()=>(ridge?'ridge-':'')+[prefs.mode,prefs.start].join('-');
function measure(r){
 const a=r.result;
 if(!a.success)return null;
 if(prefs.mode===3)return a.dist+(a.clean?0:20);
 if(prefs.mode===1)return a.dist>200?null:a.time+10*(markers.length-r.gates);
 return prefs.mode===2?Math.round(r.points):a.score;
}
function format(n){
 return n==null?'—':prefs.mode===3?n.toFixed(1)+' m':prefs.mode===1?n.toFixed(2)+' s':n.toLocaleString('en-US')+' pts';
}
function better(a,b){return a!=null&&(b==null||((prefs.mode%2)?a<b:a>b))}
function refresh(){
 $('mountain').innerHTML=ridge?'Eagle’s<br><em>Spine</em>':'Devil’s<br><em>Cathedral</em>';
 const list=[ridge?'Eagle’s Spine':'Devil’s Cathedral',prefs.pair?'Two together':'Solo',modes[prefs.mode],starts[prefs.start][0]];
 rows.forEach((id,i)=>{
  $(id).querySelector('b').textContent=list[i];
  $(id).classList.toggle('active',i===focus);
 });
 $('brief').textContent=prefs.start===6?'Practice turning, braking and flaring from an open canopy above Zermatt.':ridge&&!prefs.mode?'Follow the snowy crest to the foothills and land in Zermatt.':brief[prefs.mode];
 $('launch').querySelector('span').textContent=!prefs.start?'Go to summit':prefs.pair?'Launch together':'Start flight';
 $('launch').querySelector('kbd').textContent=pads.some(Boolean)?'A':'Enter';
 const best=records[recordKey()];
 $('best').textContent=best!=null?'Personal best   ·   '+format(best):prefs.pair?'Red and blue   /   Shared countdown':'↓ ↑  Select     ·     ← →  Change';
 save('settings',prefs);
}
function choice(i,dir){
 focus=i;
 if(i===0){prefs.ridge=!ridge;setMountain(prefs.ridge)}
 if(i===1)prefs.pair=!prefs.pair;
 if(i===2){
  prefs.mode=(prefs.mode+4+dir)%4;
  if(prefs.mode===1||prefs.mode===2)prefs.start=0;
 }
 if(i===3){
  prefs.start=(prefs.start+starts.length+dir)%starts.length;
  if(prefs.start&&[1,2].includes(prefs.mode))prefs.mode=0;
 }
 refresh();
}
rows.forEach((id,i)=>$(id).onclick=e=>choice(i,e.clientX&&e.clientX<$(id).getBoundingClientRect().left+$(id).offsetWidth*.5?-1:1));
function clear(){
 keys.clear();taps.clear();edges[0]=[];edges[1]=[];debt=0;
}
function setUI(menu){
 $('menu').hidden=!menu;$('views').hidden=menu;
 document.body.classList.toggle('menu',menu);
 $('views').classList.toggle('duo',prefs.pair);
 document.activeElement?.blur();
}
function home(){
 if(panel.open)panel.close();
 state='menu';clear();setUI(true);$('replay').hidden=$('count').hidden=true;
 $('help').firstChild.textContent='Controls ';refresh();sound();
}
function launch(){
 if(panel.open)panel.close();
 clear();setUI(false);windOn();delay=0;
 state=prefs.start?'count':'summit';counter=prefs.pair?3:1.5;
 $('replay').hidden=true;$('count').hidden=state==='summit';
 $('count').textContent=Math.ceil(counter);
 $('views').replaceChildren();
 $('help').firstChild.textContent='Pause ';
 runners=Array.from({length:prefs.pair?2:1},(_,i)=>pilot(i,prefs.start,prefs.pair));
 panes=runners.map(r=>{
  const pane=document.createElement('div');pane.className='pane';pane.style.setProperty('--suit',r.id?'#3199ff':'#ff5141');
  pane.innerHTML='<div class="topline"><i></i><span></span></div><div class="target"></div><div class="banner"></div><div class="meter"></div><div class="metrics">'+['km/h','m clear','m/s down','points'].map(s=>'<div><b>0</b><small>'+s+'</small></div>').join('')+'</div><div class="tip"></div>';
  $('views').append(pane);return pane;
 });
}
function pause(){
 if(state==='results')return;
 if(state==='paused'){resume();return}
 before=state;state='paused';clear();sound();
 $('title').textContent=before==='menu'?'Flight controls':'Paused';
 $('instructions').hidden=false;$('scores').hidden=true;
 $('again').hidden=$('quit').hidden=before==='menu';$('watch').hidden=true;
 $('resume').textContent=before==='menu'?'Back':'Resume';
 panel.showModal();$('resume').focus({preventScroll:true});panel.scrollTop=0;
}
function resume(){
 if(state==='results'){launch();return}
 panel.close();state=before;clear();last=performance.now();
}
function results(store=true){
 state='results';clear();sound();$('replay').hidden=true;$('views').hidden=false;
 const scores=runners.map(measure),key=recordKey();
 if(store)for(const n of scores){
  if(better(n,session[key]))session[key]=n;
  if(better(n,records[key])){records[key]=n;save('records',records)}
 }
 $('instructions').hidden=true;$('scores').hidden=false;
 const win=better(scores[0],scores[1])?'Red wins':better(scores[1],scores[0])?'Blue wins':scores[0]==null?'Flight over':'Tie';
 $('title').textContent=prefs.pair&&prefs.mode?win:prefs.pair?'Flight complete':runners[0].outcome;
 const row=(title,get)=>'<tr><td>'+title+'</td>'+runners.map(r=>'<td>'+get(r)+'</td>').join('')+'</tr>';
 $('scores').innerHTML='<table><tr><th>'+modes[prefs.mode]+'</th>'+runners.map(r=>'<th>'+pilotsNames[r.id]+'</th>').join('')+'</tr>'+
  row('Touchdown',r=>r.outcome)+row('Result',r=>'<b>'+format(measure(r))+'</b>')+
  row('Off centre',r=>Math.round(r.result.dist)+' m')+row('Descent rate',r=>r.result.sink.toFixed(1)+' m/s')+
  row('Peak speed',r=>Math.round(r.peak*3.6)+' km/h')+row('Flight time',r=>r.result.time.toFixed(1)+' s')+
  (prefs.mode===1?row('Rings',r=>r.gates+' / 10'):'')+row('Bonuses',r=>r.medals.join(', ')||'—')+
  '</table><p>Personal best <b>'+format(records[key])+'</b> &nbsp; Session <b>'+format(session[key])+'</b></p>'+
  (prefs.mode===1?'<p>Land within 200 m of Zermatt. Each missed ring adds 10 seconds.</p>':prefs.mode===3?'<p>A firm touchdown adds 20 m to the measured distance.</p>':'');
 $('resume').textContent='Fly again';$('again').hidden=true;$('quit').hidden=$('watch').hidden=false;
 panel.showModal();$('resume').focus({preventScroll:true});panel.scrollTop=0;
}
$('launch').onclick=$('again').onclick=launch;$('resume').onclick=resume;
$('quit').onclick=home;$('help').onclick=pause;
panel.oncancel=e=>{e.preventDefault();state==='results'?home():resume()};
$('watch').onclick=()=>{
 panel.close();state='replay';clear();angle=0;replayTime=0;
 $('views').hidden=true;$('replay').hidden=false;
};
$('angle').onclick=()=>angle=(angle+1)%3;
$('endReplay').onclick=()=>results(false);
function navigate(i){
 if(state==='paused'||state==='results'){
  const actions=[...panel.querySelectorAll('button:not([hidden]),input')].filter(a=>a.offsetWidth);
  if(i===1)document.activeElement?.click();
  else if([0,3,8].includes(i))state==='results'?home():resume();
  else if(i>=12)actions[(actions.indexOf(document.activeElement)+(i===12||i===14?-1:1)+actions.length)%actions.length]?.focus();
 }else if(i===3||i===8)pause();
 else if(state==='summit'&&i===1){
  state='count';clear();$('count').hidden=false;
 }else if(state==='menu'){
  if(i===1)launch();
  if(i===12||i===13){focus=(focus+(i===13?1:rows.length-1))%rows.length;refresh()}
  if(i===14||i===15)choice(focus,i===15?1:-1);
 }else if(state==='replay'){
  if(i===2)$('angle').click();if(i===0)results(false);
 }
}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey||panel.open)return;
 const c=e.code;
 if(c==='Enter'&&document.activeElement.matches('button:focus-visible'))return;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'].includes(c))e.preventDefault();
 if(e.repeat)return;
 if(c==='Escape'){e.preventDefault();pause();return}
 if(state==='summit'&&(c==='Space'||c==='Enter')){navigate(1);return}
 if(state==='menu'||state==='replay'){
  const v={ArrowUp:12,ArrowDown:13,ArrowLeft:14,ArrowRight:15,Enter:1,Space:1,KeyV:2,Backspace:0};
  if(c in v)navigate(v[c]);return;
 }
 if(c==='KeyT')restartAt=performance.now();
 keys.add(c);taps.add(c);
});
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyT')restartAt=0});
window.addEventListener('blur',()=>{if(['summit','count','flying','replay'].includes(state))pause()});
let restartAt=0;
function poll(now){
 const list=SnowRemote.connected();
 let changed=false,command=null;
 for(let i=0;i<2;i++)if(pads[i]&&!list.some(p=>p.index===slots[i])){
  slots[i]=null;pads[i]=null;old[i]=[];edges[i]=[];changed=true;
  if(['flying','count','summit'].includes(state)&&i<runners.length)pause();
 }
 for(const p of list)if(!slots.includes(p.index)&&slots.includes(null)){slots[slots.indexOf(null)]=p.index;changed=true}
 for(let i=0;i<2;i++){
  const p=pads[i]=list.find(a=>a.index===slots[i])||null;
  const buttons=p?.buttons.map(SnowRemote.down)||[];
  if(p){
   if(state==='menu'||panel.open){
    buttons[12]||=p.axes[1]<-.7;buttons[13]||=p.axes[1]>.7;
   buttons[14]||=p.axes[0]<-.7;buttons[15]||=p.axes[0]>.7;
   }
   for(let j=0;j<buttons.length;j++)if(buttons[j]&&!old[i][j]){
    edges[i][j]=true;if(command===null&&[0,1,2,3,8,12,13,14,15].includes(j))command=j;
   }
  }
  old[i]=buttons;
  if(retry[i](p,now,state==='flying'&&i<runners.length).fire)launch();
 }
 if(keys.has('KeyT')&&restartAt&&now-restartAt>600)launch();
 if(changed){
  $('pads').textContent=list.length?'●  '+min(2,list.length)+' controller'+(list.length>1?'s':''):'Keyboard';
  if(state==='menu')refresh();
 }
 if(command!==null)navigate(command);
}
function input(i){
 const p=pads[i],held=c=>+keys.has(c);
 const axis=n=>{let a=p?.axes[n]||0;return Math.sign(a)*clamp((abs(a)-.13)/.87)};
 const down=n=>p?.buttons[n]?.value||+!!p?.buttons[n]?.pressed;
 const [l,r,f,b,zl,zr,open,flare,roll,cl,cr,lookL,lookR]=i?
  ['KeyJ','KeyL','ArrowUp','ArrowDown','KeyU','KeyO','Enter','ControlRight','KeyI','KeyK','Semicolon','Numpad1','Numpad3']:
  ['KeyA','KeyD','KeyW','KeyS','KeyQ','KeyE','Space','ShiftLeft','KeyR','KeyZ','KeyC','KeyF','KeyH'];
 return {turn:held(l)-held(r)-axis(0),pitch:held(f)-held(b)-axis(1),
  left:max(down(6),held(zl)),right:max(down(7),held(zr)),carve:held(cl)-held(cr)+down(4)-down(5),
  look:held(lookL)-held(lookR)-axis(2),lookY:-axis(3),
  spin:edges[i][14]||taps.has(i?'KeyN':'ArrowLeft')?-1:
       edges[i][15]||taps.has(i?'KeyM':'ArrowRight')||edges[i][2]||taps.has(roll)?1:0,open:edges[i][0]||taps.has(open),flare:down(1)>.5||held(flare)};
}

const aim=at(new T.Mesh(new T.RingGeometry(2.6,3.4,40),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide})),scene);
aim.rotation.x=-PI/2;
function hud(r,mark){
 const pane=panes[r.id],pad=pads[r.id],canopy=r.phase==='silk';
 const put=(sel,t)=>{const n=pane.querySelector(sel);if(n.textContent!==t)n.textContent=t;n.hidden=!t};
 const target=atan2(-r.x,goal-r.z),dif=wrap(target-r.yaw),range=hypot(r.x,goal-r.z);
 const location=stages.filter(s=>s[1]<=r.z).at(-1)?.[0]||stages[0][0];
 const friend=runners[1-r.id];
 const distance=friend?hypot(friend.x-r.x,friend.y-r.y,friend.z-r.z):0;
 put('.topline span',pilotsNames[r.id]+'   /   '+location+(friend?'   ·   '+pilotsNames[friend.id]+' '+Math.round(distance)+' m':''));
 put('.target',(abs(dif)<.045?'▲':dif>0?'◀':'▶')+'  Zermatt  '+Math.round(range)+' m');
 const still=(state==='count'||state==='summit')&&!r.start;
 const values=[still?0:Math.round(hypot(r.v,r.sink)*3.6),Math.round(max(0,r.agl)),still?'0.0':r.sink.toFixed(1),Math.round(r.points)];
 pane.querySelectorAll('.metrics b').forEach((b,i)=>{if(b.textContent!==String(values[i]))b.textContent=values[i]});
 const open=pad?'B':r.id?'Enter':'Space',flare=pad?'A':r.id?'Right Ctrl':'Shift';
 const banner=pane.querySelector('.banner');
 banner.className='banner';
 let info='',tip='',readout='';
 if(r.result){
  info=r.outcome;tip=runners.some(a=>!a.result)?'Waiting for the other pilot':'';
 }else if(state==='summit'){
  info=(pads.some(Boolean)?'A':'Enter')+(prefs.pair?'   Jump together':'   Jump');
  tip=(pad?'Right stick':r.id?'Numpad 1 / 3':'F / H')+'   Look around';
 }else if(state==='count')tip=r.start===6?'Canopy school':'Get ready';
 else if(r.phase==='opening')info='Opening canopy';
 else if(canopy){
  const windNow=wind(r.x,r.z);
  readout='Wind '+(windNow>0?'← ':'→ ')+abs(windNow).toFixed(1)+' m/s   ·   Flare '+Math.round(r.energy*100)+'%';
  if(mark&&r.agl>9){
   const miss=hypot(mark.x,mark.z-goal),delta=range-hypot(mark.x-r.x,mark.z-r.z);
   const status=miss<21?'On target':abs(dif)>.1?'Turn '+(dif>0?'left':'right'):delta>0?'Short':'Long';
   put('.target',(abs(dif)<.045?'▲':dif>0?'◀':'▶')+'  Zermatt '+Math.round(range)+' m   ·   '+status+'   '+Math.round(miss)+' m');
  }
  tip=(pad?'ZL / ZR':r.id?'U / O':'Q / E')+'  Brakes    ·    '+flare+'  Flare';
  if(r.agl<flareHeight&&r.energy>.4){info=flare+'   FLARE';banner.classList.add('flare')}
  else if(r.flare>.45)info=r.lift>.1?'Flaring':'Release brakes';
  else if(abs(r.roll)>.38&&r.agl<20)info='Level the canopy';
  else if(r.agl<12)info='Prepare to flare';
 }else{
  if(deployCue(r)){
   info=open+'   Open parachute';banner.classList.add('hot');
  }else if(r.until>r.clock)info=r.message;
  else if(r.z>4800)info='Approaching Zermatt';
  if(prefs.mode===1)readout=r.gates+' / 10 rings   ·   '+r.clock.toFixed(1)+' s';
  else if(r.combo>1)readout=r.combo+'× proximity';
  tip=open+'  Parachute    ·    '+(pad?'ZL / ZR':r.id?'U / O':'Q / E')+'  Spread / tuck';
 }
 put('.banner',info);put('.meter',readout);put('.tip',tip);
}
function aimCamera(r,w,h,menu,waiting){
 camera.clearViewOffset();camera.aspect=w/h;
 const chute=r.opening;
 if(menu){
  camera.position.set(r.x+1.21,r.y+3.04,r.z-2.9);
  camera.lookAt(r.x-.12,r.y+.23,r.z+.47);
  camera.fov=49;
  if(w>740)camera.setViewOffset(w,h,-.193*w,0,w,h);
 }else{
  const look=r.yaw+r.look*1.68;
  const distance=(prefs.pair?6.1:4.6)+chute*(prefs.pair?10:9.4)+(r.result?1.6:0);
  let x=r.x-sin(look)*distance,z=r.z-cos(look)*distance;
  const lift=waiting&&!r.start?(ridge?2.5:1.8):(prefs.pair?3.1:2.6)+chute*5.35;
  const y=max(r.y+lift,surface(x,z)+1.6);
  camera.position.set(x,y,z);
  const pitch=atan2(r.y+.42+1.03*chute-y,distance);
  const drop=ridge&&!r.start&&!waiting?.22*sin(PI*clamp(r.z/350)):0;
  camera.rotation.set(pitch-drop+r.lookY*.56,PI+look,r.roll*.18,'YXZ');
  camera.fov=64+min(12,r.v*.15)+(w<h?9:0);
  if(state==='replay'&&angle){
   const a=angle===1?r.yaw+1.18:r.yaw+2.91;
   camera.position.set(r.x-distance*sin(a),r.y+1.4+chute*3.8,r.z-distance*cos(a));
   camera.position.y=max(camera.position.y,surface(camera.position.x,camera.position.z)+1.7);
   camera.lookAt(r.x,r.y+chute*2,r.z);
  }
 }
 camera.updateProjectionMatrix();
}
function sample(r){
 const {id,x,y,z,yaw,v,sink,phase,spin,roll,pitch,span,opening,left,right,agl,clock,runout,result,look,lookY}=r;
 return {id,x,y,z,yaw,v,sink,phase,spin,roll,pitch,span,opening,left,right,agl,clock,runout,result,look,lookY};
}
function replayAt(r,t){
 const idx=min(r.records.length-1,Math.floor(t*20));
 const a=r.records[idx],b=r.records[idx+1]||a,s={...a,path:r.path};
 for(const k of ['x','y','z','v','sink','roll','pitch','span','opening','left','right','agl','clock','runout'])s[k]=mix(a[k],b[k],t*20-idx);
 for(const k of ['spin','yaw'])s[k]=a[k]+wrap(b[k]-a[k])*(t*20-idx);
 return s;
}
function historyStep(r){
 if(r.clock+r.runout+1e-7>=r.records.length/20){
  r.records.push(sample(r));
  if(r.phase==='wing')r.path.push(smokePoint(r));
 }
}
const showcase=[pilot(0,1),pilot(1,1)];
function display(now){
 const menu=state==='menu'||state==='paused'&&before==='menu';
 const replay=state==='replay'||state==='paused'&&before==='replay';
 const waiting=['summit','count'].includes(state==='paused'?before:state);
 const views=menu?showcase:replay?runners.map(r=>replayAt(r,replayTime)):runners;
 if(menu)for(const r of views){
  const t=now*.36;
  Object.assign(r,{x:r.id?-2.6:0,z:r.id?412:405,y:lineY(405)+(r.id?-2.56:0)+sin(t+r.id)*.4,clock:8,roll:(r.id?.57:-.58)-.09*sin(t),yaw:r.id?-.08:.05});
  r.path=[];
  for(let j=0;j<98;j++){
   const u=(98-j)*.049;
   r.path.push(smokePoint({...r,x:r.x+(r.id?-1:1)*u*3,z:r.z-30*u,y:r.y+u*9,clock:8-u}));
  }
 }
 const split=views.length===2&&!menu,stack=split&&innerWidth<=740;
 const w=innerWidth/(split&&!stack?2:1),h=innerHeight/(stack?2:1);
 for(let i=0;i<2;i++){
  const model=pilots[i],r=views[i];
  model.root.visible=model.smoke.trail.visible=!!r;
  if(r)pose(r,model,waiting&&!r.start);
  else model.shadow.visible=false;
 }
 cableCars(now);
 renderer.setScissorTest(true);
 for(let i=0;i<(split?2:1);i++){
  const r=views[i];
  const mark=r.phase==='silk'&&projection(r);
  if(!menu&&!replay)hud(r,mark);
  const x=stack?0:i*w,y=stack?(1-i)*h:0;
  renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h);
  aimCamera(r,w,h,menu,waiting);surroundings(r,prefs.mode===1&&!menu);
  aim.visible=!!mark;
  if(mark){
   aim.position.set(mark.x,surface(mark.x,mark.z)+.26,mark.z);
   aim.scale.setScalar(clamp(r.agl/130,.38,2.5));
  }
  renderer.render(scene,camera);
 }
}
let simTicks=0;
function frame(ms){
 const d=clamp((ms-last)/1000,0,.18);last=ms;elapsed+=d;
 poll(ms);
 if(state==='summit'){
  for(const r of runners){
   const k=input(r.id),rate=1-exp(-d*6);
   r.look=mix(r.look,k.look,rate);r.lookY=mix(r.lookY,k.lookY,rate);
  }
 }else if(state==='count'){
  counter-=d;$('count').textContent=Math.ceil(counter);
  if(counter<=0){state='flying';$('count').hidden=true;clear();simTicks=0;runners.forEach(historyStep)}
 }else if(state==='flying'){
  debt+=d;
  const controls=runners.map(r=>input(r.id));
  while(debt>=dt){
   debt-=dt;simTicks++;
   for(const r of runners){
    const k=controls[r.id],phase=r.phase;
    fly(r,k);
    if(phase==='wing'&&r.phase==='opening')deployment(r.id);
    k.open=k.spin=false;
    historyStep(r);
   }
   if(runners.length===2)separate(...runners);
   taps.clear();edges[0]=[];edges[1]=[];
   if(runners.every(r=>r.result)){
    delay+=dt;if(delay>1.95){results();break}
   }
  }
 }else if(state==='replay'){
  replayTime+=d;
  if(replayTime>simTicks*dt)results(false);
 }
 if(state!=='flying'){edges[0]=[];edges[1]=[];taps.clear()}
 sound();if(!panel.open)display(elapsed);
 requestAnimationFrame(frame);
}
function resize(){
 renderer.setPixelRatio(min(1.4,devicePixelRatio,1850/innerWidth));
 renderer.setSize(innerWidth,innerHeight,false);display(elapsed);
}
addEventListener('resize',resize);
home();resize();requestAnimationFrame(frame);
