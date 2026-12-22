'use strict';
// Input, menus, split screen, sound and saves. Follows biathlon.js closely.
const prefsKey='snowworld.speedskating.2',menu=$('settings'),results=$('results');
function readPrefs(){
 try{return JSON.parse(localStorage.getItem(prefsKey))||{}}catch{return {}}
}
const prefs=Object.assign({mode:1,level:0,laps:2,rumble:true,sound:true,best:{},views:[0,0]},readPrefs());
prefs.mode=clamp(Math.round(prefs.mode)||0,0,2);prefs.level=clamp(Math.round(prefs.level)||0,0,2);prefs.laps=clamp(Math.round(prefs.laps)||2,1,6);
const save=()=>{try{localStorage.setItem(prefsKey,JSON.stringify(prefs));return true}catch{return false}};
// Drafting makes races quicker, so solo runs keep their own best times.
const recordKey=()=>(prefs.mode?'race':'solo')+'/'+prefs.laps;
const modes=['Solo','Computer','1 v 1'],views=['Chase','Close','Side'],keys=new Set();
const place4=['1st','2nd','3rd','4th'];
const screens=[0,1].map(()=>{
 const pane=document.createElement('section');pane.className='pane';
 pane.append($('screen').content.cloneNode(true));$('hud').append(pane);
 const ui={pane};
 for(const element of pane.querySelectorAll('[data-ui]'))ui[element.dataset.ui]=element;
 return ui;
});
const controllers=screens.map(()=>({pad:null,last:[],reader:SnowRemote.reader(),status:'',hold:0}));
let runs=[],humans=1,armed=[],countdown=0,bank=0,previous=0,visualTime=0,heldKey=null,points=[],audioContext=null;
const ready=()=>runs[0]?.phase==='ready'&&!countdown;
const pair=()=>humans===2;
const people=()=>runs.slice(0,humans);
const showText=(o,s)=>{if(o.textContent!==String(s))o.textContent=s};
const fmt=s=>{const n=Math.round(s*100);return Math.floor(n/6000)+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0')};
function audioOn(){
 if(!prefs.sound)return;
 try{
  if(!audioContext)audioContext=new (window.AudioContext||window.webkitAudioContext)();
  if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
 }catch{}
}
function tone(freq,end,length,volume,type='sine',delay=0){
 const a=audioContext;if(!a||!prefs.sound)return;
 const osc=a.createOscillator(),gain=a.createGain(),at=a.currentTime+delay;
 osc.type=type;osc.frequency.setValueAtTime(freq,at);osc.frequency.exponentialRampToValueAtTime(end,at+length);
 gain.gain.setValueAtTime(volume,at);gain.gain.exponentialRampToValueAtTime(.0001,at+length);
 osc.connect(gain).connect(a.destination);osc.start(at);osc.stop(at+length);
}
function noise(length,volume,freq,type='lowpass'){
 const a=audioContext;if(!a||!prefs.sound)return;
 const buffer=a.createBuffer(1,Math.floor(a.sampleRate*length),a.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++){const t=i/data.length;data[i]=(Math.random()*2-1)*Math.sin(Math.PI*Math.sqrt(t))**2}
 const source=a.createBufferSource(),filter=a.createBiquadFilter(),gain=a.createGain();
 source.buffer=buffer;filter.type=type;filter.frequency.value=freq;gain.gain.value=volume;
 source.connect(filter).connect(gain).connect(a.destination);source.start();
}
const thud=v=>{noise(.12,.34*v,900);tone(150,58,.16,.2*v,'triangle')};
const bell=()=>[0,.24,.48].forEach(t=>{tone(1318,1300,.42,.075,'triangle',t);tone(2637,2600,.25,.025,'sine',t)});

async function vibrate(i,test=false){
 const slot=controllers[i],device=slot.pad;
 if(!device||!prefs.rumble)return;
 const note=msg=>{if(slot.pad?.index===device.index){slot.status=msg;if(menu.open)padStatus()}};
 const motor=device.vibrationActuator||device.hapticActuators?.[0],duration=test?350:130;
 let issue='No vibration response';
 if(motor?.playEffect){
  try{
   const trigger=motor.effects?.includes('trigger-rumble')&&!motor.effects.includes('dual-rumble');
   const state=await motor.playEffect(trigger?'trigger-rumble':'dual-rumble',
    trigger?{duration,startDelay:0,leftTrigger:1,rightTrigger:1}:{duration,startDelay:0,strongMagnitude:1,weakMagnitude:1});
   if(state!=='preempted'&&state!==false&&state!=='not-supported'){note('Pulse accepted');return}
  }catch(e){issue='Rumble failed · '+e.name}
 }
 const pulse=device.hapticActuators?.[0]||motor;
 try{
  if(pulse?.pulse&&(await pulse.pulse(1,duration))!==false){note('Pulse accepted');return}
 }catch{}
 note(issue);
}
function routeMap(){
 // Home straight along the bottom, skated left to right.
 const c=course,xs=c.samples.map(p=>p.x),zs=c.samples.map(p=>p.z);
 const x0=(min(...xs)+max(...xs))/2,z0=(min(...zs)+max(...zs))/2,k=150/(max(...zs)-min(...zs));
 points=c.samples.map(p=>[80+(p.z-z0)*k,49-(p.x-x0)*k]);
 const path='M'+points.map(v=>v.map(n=>n.toFixed(1)).join(' ')).join(' L')+'Z';
 for(const ui of screens){
  for(const name of ['loop','travel'])ui[name].setAttribute('d',path);
  ui.travel.setAttribute('pathLength',1);ui.home.setAttribute('cx',points[0][0]);ui.home.setAttribute('cy',points[0][1]);
 }
}
function reset(){
 if(results.open)results.close();
 humans=prefs.mode===2?2:1;
 runs=Speed.field(humans,prefs.laps,prefs.mode===1?prefs.level:null);
 armed=people().map(()=>false);bank=countdown=0;heldKey=null;keys.clear();
 for(const slot of controllers){slot.reader=SnowRemote.reader();slot.hold=0}
 screens[1].pane.hidden=!pair();
 document.body.classList.toggle('dual',pair());
 $('race').value=prefs.mode;$('strength').value=prefs.level;$('rounds').value=prefs.laps;
 $('sound').checked=prefs.sound;$('rumble').checked=prefs.rumble;
 $('modeName').textContent=modes[prefs.mode];
 $('level').hidden=prefs.mode!==1;$('strength').disabled=prefs.mode!==1;
 $('levelName').textContent=Speed.levels[prefs.level].name;$('lapCount').textContent=prefs.laps;
 save();hud();
}
function config(changes){
 if(!ready())return;
 Object.assign(prefs,changes);reset();
}
function race(){config({mode:(prefs.mode+1)%3})}
function level(delta=1){if(prefs.mode===1)config({level:(prefs.level+delta+3)%3})}
function laps(delta){config({laps:1+(prefs.laps+delta+5)%6})}
function launch(){
 countdown=0;runs.forEach(Speed.start);tone(550,910,.31,.09);
}
function go(i){
 if(menu.open||!ready()||i>=humans)return;
 audioOn();
 if(!prefs.mode){launch();return}
 armed[i]=!armed[i];
 if(armed.every(Boolean)){countdown=3;tone(590,590,.15,.07)}
}
function cameraNext(i){prefs.views[i]=(prefs.views[i]+1)%3;save()}
function pause(open){
 if(results.open)return;
 bank=0;keys.clear();heldKey=null;
 if(open&&!menu.open){
  $('setup').hidden=!ready();$('reset').hidden=ready();
  $('resume').textContent=ready()?'Done':'Resume';
  menu.showModal();$('resume').focus();menu.scrollTop=0;padStatus();
 }else if(!open&&menu.open)menu.close();
}
function padStatus(){
 const labels=controllers.map((slot,i)=>{
  const d=slot.pad,has=d?.vibrationActuator||d?.hapticActuators?.[0];
  $('test'+i).disabled=!d||!prefs.rumble;
  if(!d)return 'P'+(i+1)+' · Keyboard   /   press a pad button to connect';
  const id=SnowRemote.binding(d);
  return 'P'+(i+1)+' · Browser index '+d.index+'   /   '+(id===null?'Restart off':'Hold #'+id)+'   /   '+(slot.status||(has?'Test vibration':'No rumble reported by browser'));
 });
 showText($('padStatus'),labels.join('\n'));
}
const nameOf=r=>r.bot?'Skater '+outfits[r.player].tag:pair()?'Player '+(r.player+1):'You';
function addTable(title,head,rows,mine){
 const body=$('splits');
 if(title){const h=document.createElement('h3');h.textContent=title;body.append(h)}
 const table=document.createElement('table'),top=table.createTHead().insertRow(),main=table.createTBody();
 for(const n of head){const th=document.createElement('th');th.textContent=n;top.append(th)}
 rows.forEach((row,i)=>{const tr=main.insertRow();if(i===mine)tr.className='you';for(const n of row)tr.insertCell().textContent=n});
 body.append(table);
}
function finish(){
 // Let any computer skaters still on the ice complete their race.
 for(let i=0;i<120*240&&runs.some(r=>r.phase==='race');i++)Speed.advance(runs);
 const mine=people(),totals=mine.map(Speed.time),key=recordKey(),old=prefs.best[key],best=min(...totals),winner=mine[totals.indexOf(best)];
 const personal=!old||best<old.time;
 let saved=true;
 if(personal){prefs.best[key]={time:best,laps:winner.lapTimes.map(t=>Math.round(t*100)/100)};saved=save()}
 const order=Speed.order(runs);
 $('finishLabel').textContent=course.name.toUpperCase()+'   /   '+prefs.laps*course.length+' M';
 $('final').textContent=pair()?(totals[0]===totals[1]?'Dead heat':'Player '+(winner.player+1)+' wins'):prefs.mode?(order[0]===mine[0]?'You win':place4[order.indexOf(mine[0])]+' place'):fmt(best);
 $('record').textContent=(prefs.mode?fmt(best)+'    •    ':'')+(personal?(saved?'New best':'Best this visit'):'Best '+fmt(old.time));
 $('splits').replaceChildren();
 if(runs.length>1)addTable('',['','Skater','Time','Best lap','Top speed'],order.map((r,i)=>[place4[i],nameOf(r),fmt(Speed.time(r)),fmt(min(...r.lapTimes)),Math.round(r.peak*3.6)+' km/h']),pair()?-1:order.indexOf(mine[0]));
 mine.forEach(r=>{
  let sum=0;
  addTable((pair()?'P'+(r.player+1)+'   /   ':'')+'Laps'+(r.bumps?'   ·   '+r.bumps+(r.bumps>1?' bumps':' bump'):''),['Lap','Lap time','Total'],r.lapTimes.map((t,i)=>[i+1,fmt(t),fmt(sum+=t)]));
 });
 $('again').textContent=(controllers[0].pad?'A':'Space')+'  ·  Back to start';
 results.showModal();[440,554,659,880].forEach((f,i)=>tone(f,f,.39,.075,'sine',i*.095));
}
$('mode').onclick=race;$('level').onclick=()=>level();$('less').onclick=()=>laps(-1);$('more').onclick=()=>laps(1);
for(const [id,key] of [['race','mode'],['strength','level'],['rounds','laps']])
 $(id).onchange=e=>config({[key]:Number(e.target.value)});
$('sound').onchange=e=>{prefs.sound=e.target.checked;save();audioOn();tone(660,730,.12,.06)};
$('rumble').onchange=e=>{prefs.rumble=e.target.checked;save();padStatus()};
$('go').onclick=()=>{if(pair()){armed.fill(false);go(1)}go(0)};
$('again').onclick=reset;
$('resume').onclick=$('close').onclick=()=>pause(false);
$('reset').onclick=()=>{pause(false);reset()};
menu.oncancel=e=>{e.preventDefault();pause(false)};
results.oncancel=e=>{e.preventDefault();reset()};
addEventListener('pointerdown',audioOn);
screens.forEach((ui,i)=>{
 ui.cam.onclick=()=>cameraNext(i);ui.menuButton.onclick=()=>pause(true);
 $('test'+i).onclick=()=>vibrate(i,true);
});
addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.code;audioOn();
 if(menu.open)return;
 if(results.open){if(k==='Enter'||k==='Space'){e.preventDefault();reset()}return}
 if(k==='Escape'){e.preventDefault();pause(true);return}
 if(k==='Space'||k==='Enter'||k.startsWith('Arrow'))e.preventDefault();
 keys.add(k);
 if(k==='KeyT')heldKey=performance.now();
 if(k==='KeyV')cameraNext(0);
 if(k==='KeyM'&&pair())cameraNext(1);
 if(ready()){
  if(k==='Digit2')race();
  if(k==='KeyC'||k==='ArrowLeft'||k==='ArrowRight')level(k==='ArrowLeft'?-1:1);
  if(k==='ArrowUp'||k==='ArrowDown')laps(k==='ArrowUp'?1:-1);
  if(k==='Space'||k==='Enter')go(pair()&&k==='Enter'?1:0);
 }
});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyT')heldKey=null});
function blurGame(){
 keys.clear();heldKey=null;
 if(runs.length&&!ready()&&!results.open)pause(true);
}
addEventListener('blur',blurGame);
document.addEventListener('visibilitychange',()=>{if(document.hidden)blurGame()});
function poll(now){
 const pads=SnowRemote.connected();
 // Pin by browser index even when two pads report the same model name.
 if(!pair()&&!pads.some(p=>p.index===controllers[0].pad?.index)){
  controllers[1].pad=null;
 }
 const free=pads.filter(p=>!controllers.some(s=>s.pad?.index===p.index));
 controllers.forEach((s,i)=>{
  const old=s.pad;
  s.pad=pads.find(p=>p.index===old?.index)||free.shift()||null;
  if(s.pad?.index!==old?.index){
   if(old&&i<humans)blurGame();
   s.status='';s.last=s.pad?s.pad.buttons.map(SnowRemote.down):[];
  }
  const buttons=s.pad?s.pad.buttons.map(SnowRemote.down):[];
  const retry=s.reader(s.pad,now,!menu.open&&!results.open);
  s.hold=max(retry.progress,i===0&&heldKey!==null?clamp((now-heldKey)/600,0,1):0);
  s.retry=retry.fire||s.hold>=1;
  s.tap=buttons.map((v,j)=>v&&!s.last[j]&&retry.button!==j);
  s.last=buttons;s.held=j=>buttons[j]&&retry.button!==j;
 });
 const active=controllers.slice(0,humans);
 const any=j=>active.some(s=>s.tap[j]);
 if(results.open){if(any(1))reset();return []}
 if(any(8)){pause(!menu.open);return []}
 if(menu.open){
  padStatus();
  if(any(0)||any(1))pause(false);
  return [];
 }
 if(active.some(s=>s.retry)){reset();return []}
 if(ready()){
  if(any(3))race();
  else if(any(14)||any(15))level(any(14)?-1:1);
  else if(any(12)||any(13))laps(any(12)?1:-1);
  else active.forEach((s,i)=>{if(s.tap[1])go(i)});
 }
 const key=(a,b)=>Number(keys.has(b))-Number(keys.has(a)),solo=!pair();
 return people().map((r,i)=>{
  const {pad,tap,held}=controllers[i];
  if(tap[2])cameraNext(i);
  const raw=pad?.axes[0]||0,stick=Math.sign(raw)*clamp((abs(raw)-.12)/.88,0,1);
  const x=(i?0:key('KeyA','KeyD'))||((i||solo)?key('ArrowLeft','ArrowRight'):0);
  return {steer:x||stick,
   push:keys.has(i?'Enter':'Space')||keys.has(i?'ArrowUp':'KeyW')||solo&&(keys.has('ArrowUp')||keys.has('Enter'))||held(1),
   rest:keys.has(i?'ShiftRight':'ShiftLeft')||solo&&keys.has('ShiftRight')||held(6)};
 });
}

function hud(){
 const choose=ready(),p=controllers[0].pad;
 document.body.classList.toggle('ready',choose);$('pre').hidden=!choose;
 if(choose){
  const best=prefs.best[recordKey()];
  showText($('go').firstChild,prefs.mode?'Start race ':'Start run ');
  showText($('goKey'),pair()?'Both':p?'A':'Space');
  showText($('best'),course.name+'   •   '+prefs.laps*course.length+' m'+(best?'   •   Best '+fmt(best.time):''));
  const skaters=prefs.mode===1;
  showText($('tips'),p?'X  Race   •   '+(skaters?'← →  Skaters   •   ':'')+'↑ ↓  Laps   •   −  Controls':
   '[2]  Race   •   '+(skaters?'C  Skaters   •   ':'')+'↑ ↓  Laps   •   Esc  Controls');
 }
 people().forEach(hudPane);
}
function hudPane(r,i){
 const ui=screens[i],slot=controllers[i],p=!!slot.pad;
 const text=(key,value)=>showText(ui[key],value),hide=(name,b)=>ui[name].hidden=!!b;
 const wait=r.phase==='ready',skate=r.phase==='race',done=r.phase==='done';
 const last=r.lap===r.laps,remaining=Math.ceil(course.length-r.d),length=course.length;
 const recover=p?'ZL':pair()?i?'R Shift':'L Shift':'Shift',push=p?'A':i?'Enter':'Space';
 hide('race',!skate);hide('map',done);hide('pulse',done);hide('lap',wait);hide('progress',wait||done);
 hide('restartHint',!slot.hold);text('restartHint','Restart  '+Math.floor(slot.hold*100)+'%');
 text('racerName','P'+(i+1)+'   ·   '+(p?'Pad '+(i+1):'Keys'));
 const order=runs.length>1?Speed.order(runs):null,rank=order?'   ·   '+place4[order.indexOf(r)]:'';
 text('lap',(done?'FINISHED':last?'FINAL LAP':'LAP  '+r.lap+' / '+r.laps)+rank);
 text('time',fmt(Speed.time(r)));
 ui.progress.firstElementChild.style.width=100*Speed.travelled(r)/(r.laps*length)+'%';
 function mark(node,o){
  node.style.display=o?'':'none';if(!o)return;
  const pt=points[Math.round(o.d*4)%points.length];node.setAttribute('cx',pt[0]);node.setAttribute('cy',pt[1]);
  node.style.fill='#'+outfits[o.player].trim.toString(16).padStart(6,'0');
 }
 mark(ui.marker,r);
 const others=runs.filter(o=>o!==r);for(let j=0;j<3;j++)mark(ui['rival'+j],others[j]);
 ui.travel.style.strokeDasharray=r.d/length+' 1';
 text('speed',Math.round(r.v*3.6));
 ui.rate.style.width=clamp(r.v/13.6,0,1)*100+'%';
 text('pace','Stamina  '+Math.round(r.energy*100)+'%');
 ui.fuel.style.width=r.energy*100+'%';
 ui.fuel.style.background=r.energy<.22?'#ff754c':r.energy<.45?'#ffc34b':'#71efae';
 text('distance',wait?length+' m  /  lap':remaining+(last?' m to finish':' m to lap line'));
 let tips='',stage='';
 const note=r.notice;
 hide('split',!note||note.until<r.time||done);
 if(note)text('split',note.text||'L'+Math.ceil(note.n/5)+'   ·   Split '+((note.n-1)%5+1)+'/5   ·   '+(note.gap===0?'Level':abs(note.gap).toFixed(2)+' s '+(note.gap<0?'ahead':'behind')));
 if(wait){
  if(countdown)stage='Start in '+Math.ceil(countdown);
  else if(pair())stage=armed[i]?'Ready   ·   Waiting for P'+(2-i):push+'   ·   Ready up';
 }else if(skate){
  const bend=course.at(r.d).bend>.02,soon=!bend&&course.at(r.d+22).bend>.02;
  const wide=bend&&r.side>.45&&r.v>10.5,tired=r.energy<.12&&r.effort>.35;
  text('cam',views[prefs.views[i]]+'  ·  '+(p?'Y':i?'M':'V'));
  text('technique',r.hit>0?'Bump':r.edge>.2?'Soft snow':wide?'Drifting wide':tired?'Fatigued':r.glide>.5?'Recovering':r.draft>.45?'Drafting':r.effort>.72?(r.cross>.5?'Sprint crossovers':'Sprint'):r.cross>.5?'Crossovers':'Cruising');
  if(last&&remaining<=60)stage='Finish in '+remaining+' m';
  else if(r.time<3.4)stage='Hold '+push+' to push   ·   '+recover+' to recover';
  else if(last&&r.laps>1&&r.d<45)stage='Final lap';
  else if(tired)stage='Low stamina   ·   '+recover+' to recover';
  else if(soon&&r.lap===1)stage='Left bend   ·   Lean in or ease off';
  tips=(p?'Stick':i?'← →':'A D')+'  Steer   •   Hold '+push+'  Push   •   Hold '+recover+'  Recover';
 }else stage='Finished   ·   '+fmt(Speed.time(r))+(pair()&&runs[1-i].phase!=='done'?'   ·   Waiting for P'+(2-i):'');
 text('stage',stage);hide('stage',!stage);text('instructions',tips);
}
// Short messages at checkpoints. In 1 v 1 the core publishes both gaps together.
function announce(r,before,lapBefore){
 const until=r.time+3.2,n=r.checks.length;
 if(prefs.mode===1&&n>before&&r.phase==='race'){
  const first=min(...runs.filter(o=>o!==r&&o.checks.length>=n).map(o=>o.checks[n-1]));
  r.notice={until,text:first<r.checks[n-1]?abs(r.checks[n-1]-first).toFixed(2)+' s behind the leader':'You lead'};
 }
 if(r.lap>lapBefore&&!prefs.mode){
  const k=r.lapTimes.length-1,best=prefs.best[recordKey()]?.laps,sum=a=>a.slice(0,k+1).reduce((x,y)=>x+y,0);
  const gap=best?sum(r.lapTimes)-sum(best):0;
  r.notice={until,text:'Lap '+(k+1)+'   ·   '+fmt(r.lapTimes[k])+(best?'   ·   '+abs(gap).toFixed(2)+' s '+(gap<0?'ahead of best':'behind best'):'')};
 }
 if(r.lap>lapBefore&&r.lap===r.laps&&r.player===min(...people().filter(o=>o.lap===o.laps).map(o=>o.player)))bell();
}
function tick(now){
 const elapsed=clamp((now-previous)/1000,0,.15);previous=now;
 const inputs=poll(now);
 if(!menu.open&&!results.open){
  bank+=elapsed;visualTime+=elapsed;
  while(bank>=Speed.dt){
   bank-=Speed.dt;
   if(countdown){
    const was=Math.ceil(countdown);countdown=max(0,countdown-Speed.dt);
    if(!countdown)launch();else if(Math.ceil(countdown)!==was)tone(590,590,.15,.07);
    continue;
   }
   if(runs[0].phase==='ready')continue;
   const old=people().map(r=>({stroke:Math.floor(r.stroke*2),bumps:r.bumps,checks:r.checks.length,lap:r.lap}));
   Speed.advance(runs,inputs);
   people().forEach((r,i)=>{
    const o=old[i];
    if(o.stroke!==Math.floor(r.stroke*2)&&r.phase==='race')noise(.34,(pair()?.05:.08)*(.55+r.effort*.6),4300,'highpass');
    if(r.bumps>o.bumps){thud(.5+.5*r.wobble);vibrate(i)}
    announce(r,o.checks,o.lap);
   });
   if(pair())Speed.compare(...runs);
   if(people().every(r=>r.phase==='done'&&r.timer>2.6)){finish();break}
  }
  hud();draw(runs,humans,visualTime,prefs.views);
 }
 requestAnimationFrame(tick);
}
routeMap();reset();requestAnimationFrame(tick);
