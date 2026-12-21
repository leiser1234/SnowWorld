'use strict';
const prefsKey='snowworld.biathlon.2',menu=$('settings'),results=$('results');
function readPrefs(){
 try{return JSON.parse(localStorage.getItem(prefsKey))||{}}catch{return {}}
}
const prefs=Object.assign({track:0,stops:3,players:1,rule:'time',rumble:true,sound:true,best:{},views:[0,0]},readPrefs());
const save=()=>{try{localStorage.setItem(prefsKey,JSON.stringify(prefs));return true}catch{return false}};
const recordKey=()=>[prefs.track,prefs.stops,prefs.rule].join('/');
const views=['Chase','Close','Side'],keys=new Set();
const screens=[0,1].map(i=>{
 const pane=document.createElement('section');pane.className='pane';
 pane.append($('screen').content.cloneNode(true));$('hud').append(pane);
 const ui={pane};
 for(const element of pane.querySelectorAll('[data-ui]'))ui[element.dataset.ui]=element;
 return ui;
});
const controllers=screens.map(()=>({pad:null,last:[],reader:SnowRemote.reader(),status:'',hold:0}));
let runs=[],armed=[],countdown=0,bank=0,previous=0,visualTime=0,heldKey=null,points=[],audioContext=null;
const ready=()=>runs[0]?.phase==='ready'&&!countdown;
const pair=()=>runs.length===2;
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
function noise(length,volume,freq){
 const a=audioContext;if(!a||!prefs.sound)return;
 const buffer=a.createBuffer(1,Math.floor(a.sampleRate*length),a.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,3);
 const source=a.createBufferSource(),filter=a.createBiquadFilter(),gain=a.createGain();
 source.buffer=buffer;filter.type='lowpass';filter.frequency.value=freq;gain.gain.value=volume;
 source.connect(filter).connect(gain).connect(a.destination);source.start();
}

async function vibrate(i,test=false){
 const slot=controllers[i],device=slot.pad;
 if(!device||!prefs.rumble)return;
 const note=msg=>{if(slot.pad?.index===device.index){slot.status=msg;if(menu.open)padStatus()}};
 const motor=device.vibrationActuator||device.hapticActuators?.[0],duration=test?350:145;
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
function fire(i){
 if(menu.open||results.open||!runs[i])return;
 const hit=Nordic.fire(runs[i]);
 if(hit===null)return;
 vibrate(i);noise(.135,.57,7000);tone(260,62,.115,.27,'triangle');
 if(hit){tone(1290,1260,.39,.11,'sine',.072);tone(2110,2070,.21,.046,'sine',.079)}
 else tone(174,105,.24,.09,'triangle',.09);
}
function reload(i){
 if(menu.open||results.open||!runs[i]||!Nordic.reload(runs[i]))return;
 noise(.1,.14,2400);tone(770,250,.067,.08,'square');
}
function routeMap(){
 const c=runs[0].course,xs=c.samples.map(p=>p.x),zs=c.samples.map(p=>p.z);
 const x0=min(...xs),z0=min(...zs),w=max(...xs)-x0,h=max(...zs)-z0,k=min(155/w,96/h);
 points=c.samples.map(p=>[80+(w/2-p.x+x0)*k,49+(h/2-p.z+z0)*k]);
 const path='M'+points.map(v=>v.map(n=>n.toFixed(1)).join(' ')).join(' L')+'Z';
 for(const ui of screens){
  for(const name of ['loop','travel'])ui[name].setAttribute('d',path);
  ui.travel.setAttribute('pathLength',1);ui.home.setAttribute('cx',points[0][0]);ui.home.setAttribute('cy',points[0][1]);
 }
}
function reset(){
 if(results.open)results.close();
 runs=Array.from({length:prefs.players},(_,i)=>Nordic.create(prefs.track,prefs.stops,prefs.rule,i));
 armed=runs.map(()=>false);bank=countdown=0;heldKey=null;keys.clear();
 for(const slot of controllers){slot.reader=SnowRemote.reader();slot.hold=0}
 screens[1].pane.hidden=!pair();
 document.body.classList.toggle('dual',pair());
 $('route').value=prefs.track;$('rounds').value=prefs.stops;$('players').value=prefs.players;$('penalty').value=prefs.rule;
 $('sound').checked=prefs.sound;$('rumble').checked=prefs.rumble;
 $('modeName').textContent=pair()?'1 v 1':'Solo';
 $('lapCount').textContent=prefs.stops;$('courseName').textContent=runs[0].course.name;
 showRoute(runs[0].course);routeMap();save();hud();
}
function config(changes){
 if(!ready())return;
 Object.assign(prefs,changes);reset();
}
function course(delta=1){config({track:(prefs.track+delta+3)%3})}
function stops(delta){config({stops:1+(prefs.stops+delta+4)%5})}
function players(){config({players:3-prefs.players})}
function penalty(){config({rule:prefs.rule==='time'?'loop':'time'})}
function launch(){
 countdown=0;runs.forEach(Nordic.start);tone(550,910,.31,.09);
}
function go(i){
 if(menu.open||!ready()||!runs[i])return;
 audioOn();
 if(!pair()){launch();return}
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
  menu.showModal();$('resume').focus();padStatus();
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
function finish(){
 const totals=runs.map(Nordic.time),key=recordKey(),old=prefs.best[key],best=Math.min(...totals);
 const personal=!old||best<old;
 let saved=true;
 if(personal){prefs.best[key]=best;saved=save()}
 $('finishLabel').textContent=runs[0].course.name.toUpperCase()+'   /   '+runs[0].laps+' LAPS';
 $('final').textContent=pair()?(totals[0]===totals[1]?'Dead heat':'Player '+(totals.indexOf(best)+1)+' wins'):fmt(best);
 $('record').textContent=(pair()?'P1  '+fmt(totals[0])+'    •    P2  '+fmt(totals[1])+'    •    ':'')+(personal?(saved?'New best':'Best this visit'):'Best '+fmt(old));
 const body=$('splits');body.replaceChildren();
 runs.forEach((r,i)=>{
  const h=document.createElement('h3');
  h.textContent=(pair()?'P'+(i+1)+'   /   ':'')+(r.stops*5-r.misses)+' of '+r.stops*5+' hits   ·   '+fmt(r.time)+' elapsed';
  body.append(h);
  const table=document.createElement('table');body.append(table);
  table.innerHTML='<thead><tr><th>Lap</th><th>Trail</th><th>Range</th><th>Hits</th><th>Penalty</th></tr></thead>';
  const rows=table.createTBody();
  r.rows.forEach((row,j)=>{
   const tr=rows.insertRow(),last=row.hits===null;
   const charge=r.rule==='time'?'+'+(5-row.hits)*Nordic.penalty+' s':fmt(row.extra);
   for(const n of [j+1,fmt(row.ski),last?'Finish':fmt(row.range),last?'—':row.hits+'/5',last?'—':charge])tr.insertCell().textContent=n;
  });
 });
 $('again').textContent=(controllers[0].pad?'A':'Space')+'  ·  Back to start';
 results.showModal();[440,554,659,880].forEach((f,i)=>tone(f,f,.39,.075,'sine',i*.095));
}
$('mode').onclick=players;$('course').onclick=()=>course();$('less').onclick=()=>stops(-1);$('more').onclick=()=>stops(1);
for(const [id,key] of [['route','track'],['rounds','stops'],['players','players'],['penalty','rule']])
 $(id).onchange=e=>config({[key]:key==='rule'?e.target.value:Number(e.target.value)});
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
 function pointAim(e){
  const r=runs[i];
  if(r?.phase!=='shoot'||menu.open)return;
  const w=innerWidth/runs.length,k=2*rangeWidth(w/innerHeight)/w;
  r.aimX=clamp((e.clientX-w*(i+.5))*k,-4.15,4.15);
  r.aimY=clamp((innerHeight*.5-e.clientY)*k,-1.95,1.95);
 }
 ui.scope.onpointermove=pointAim;
 ui.scope.onpointerdown=e=>{if(e.button===0){pointAim(e);fire(i)}else if(e.button===2)reload(i)};
 ui.scope.oncontextmenu=e=>e.preventDefault();
});
addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.code;audioOn();
 if(menu.open)return;
 if(results.open){if(k==='Enter'||k==='Space'){e.preventDefault();reset()}return}
 if(k==='Escape'){e.preventDefault();pause(true);return}
 if(k==='Space'||k==='Enter'||k==='Slash'||k.startsWith('Arrow'))e.preventDefault();
 keys.add(k);
 if(k==='KeyT')heldKey=performance.now();
 if(k==='KeyV')cameraNext(0);
 if(k==='KeyM'&&pair())cameraNext(1);
 const i=pair()&&k==='Enter'?1:0;
 if(ready()){
  if(k==='Digit2')players();
  if(k==='KeyP')penalty();
  if(k==='KeyC'||k==='ArrowLeft'||k==='ArrowRight')course(k==='ArrowLeft'?-1:1);
  if(k==='ArrowUp'||k==='ArrowDown')stops(k==='ArrowUp'?1:-1);
  if(k==='Space'||k==='Enter')go(i);
 }else if(k==='Space'||k==='Enter')fire(i);
 else if(k==='KeyR')reload(0);
 else if(k==='Slash'||k==='Digit0'||k==='Numpad0')reload(1);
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
   if(old&&runs[i])blurGame();
   s.status='';s.last=s.pad?s.pad.buttons.map(SnowRemote.down):[];
  }
  const buttons=s.pad?s.pad.buttons.map(SnowRemote.down):[];
  const retry=s.reader(s.pad,now,!menu.open&&!results.open);
  s.hold=max(retry.progress,i===0&&heldKey!==null?clamp((now-heldKey)/600,0,1):0);
  s.retry=retry.fire||s.hold>=1;
  s.tap=buttons.map((v,j)=>v&&!s.last[j]&&retry.button!==j);
  s.last=buttons;s.held=j=>buttons[j]&&retry.button!==j;
 });
 const active=controllers.slice(0,runs.length);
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
  if(any(3))players();
  else if(any(0))penalty();
  else if(any(14)||any(15))course(any(14)?-1:1);
  else if(any(12)||any(13))stops(any(12)?1:-1);
  else active.forEach((s,i)=>{if(s.tap[1])go(i)});
 }
 const key=(a,b)=>Number(keys.has(b))-Number(keys.has(a));
 return runs.map((r,i)=>{
  const slot=controllers[i],{pad,tap,held}=slot;
  if(tap[2])cameraNext(i);
  if(tap[7])fire(i);
  if(tap[0])reload(i);
  const axis=j=>{const n=pad?.axes[j]||0;return Math.sign(n)*clamp((abs(n)-.12)/.88,0,1)};
  const x=(i?0:key('KeyA','KeyD'))||((i||!pair())?key('ArrowLeft','ArrowRight'):0);
  const y=(i?0:key('KeyS','KeyW'))||((i||!pair())?key('ArrowDown','ArrowUp'):0);
  const focus=keys.has(i?'ShiftRight':'ShiftLeft')||!pair()&&keys.has('ShiftRight')||held(6);
  return {steer:x||axis(0),aimX:x||axis(2)||axis(0),aimY:y||-axis(3)||-axis(1),
   push:keys.has(i?'Enter':'Space')||keys.has(i?'ArrowUp':'KeyW')||!pair()&&keys.has('ArrowUp')||held(1),rest:focus,focus};
 });
}

function hud(){
 const choose=ready(),r=runs[0],p=controllers[0].pad;
 document.body.classList.toggle('ready',choose);$('pre').hidden=!choose;
 if(choose){
  const best=prefs.best[recordKey()];
  showText($('goKey'),pair()?'Both':p?'A':'Space');
  showText($('best'),r.laps+' laps   •   '+r.stops*5+' shots   •   '+(r.rule==='loop'?'52 m loop':'+4 s')+' per miss'+(best?'   •   Best '+fmt(best):''));
  showText($('tips'),p?'X  Players   •   ← →  Course   •   ↑ ↓  Stops   •   B  Penalty   •   −  Controls':
   '[2]  Players   •   C  Course   •   ↑ ↓  Stops   •   P  Penalty   •   Esc  Controls');
 }
 runs.forEach(hudPane);
}
function hudPane(r,i){
 const ui=screens[i],slot=controllers[i],other=runs[1-i],p=!!slot.pad,c=r.course;
 const text=(key,value)=>showText(ui[key],value),hide=(name,b)=>ui[name].hidden=!!b;
 const ready=r.phase==='ready',bonus=r.phase==='penalty',ski=r.phase==='ski'||bonus,done=r.phase==='done';
 const lane=Nordic.inScope(r),last=r.lap===r.laps,remaining=Math.ceil(Nordic.path(r).length-r.d);
 const steady=p?'ZL':pair()?i?'R Shift':'L Shift':'Shift',push=p?'A':i?'Enter':'Space';
 const load=p?'B':i?'0':'R';
 ui.pane.classList.toggle('shooting',lane);
 hide('scope',!lane);hide('race',!ski);hide('ammo',!lane);
 hide('map',lane||done||bonus||r.phase==='enter');hide('pulse',done);hide('lap',ready);hide('progress',ready||done);
 hide('restartHint',!slot.hold);text('restartHint','Restart  '+Math.floor(slot.hold*100)+'%');
 ui.iris.style.opacity=r.phase==='enter'?max(0,1-abs(r.timer-Nordic.entry+.24)*4.2):r.phase==='leave'?clamp((r.timer-.8)/.32,0,1):0;
 text('racerName','P'+(i+1)+'   ·   '+(p?'Pad '+(i+1):'Keys'));
 text('lap',last?'FINAL LAP':'LAP  '+r.lap+' / '+r.laps);
 text('time',fmt(Nordic.time(r)));text('clockLabel',r.misses&&r.rule==='time'?'TIME   +'+r.misses*Nordic.penalty+' S':'RACE TIME');
 ui.progress.firstElementChild.style.width=100*((r.lap-1)+(bonus?1:r.d/c.length))/r.laps+'%';
 function mark(node,d){
  const pt=points[min(points.length-1,Math.round(d*4))];node.setAttribute('cx',pt[0]);node.setAttribute('cy',pt[1]);
 }
 mark(ui.marker,r.d);ui.rival.style.display=other?'':'none';
 if(other)mark(ui.rival,other.phase==='penalty'?0:other.d);
 ui.travel.style.strokeDasharray=r.d/c.length+' 1';
 text('heart',Math.round(r.pulse));ui.pulse.style.setProperty('--beat',1+.14*Math.pow(1-r.beat,10));
 ui.rate.style.width=16+clamp((r.pulse-78)/108,0,1)*84+'%';
 ui.rate.style.background=r.pulse>160?'#ff624d':r.pulse>134?'#ffcb44':'#60f1df';
 ui.fuel.style.width=r.energy*100+'%';
 ui.fuel.style.background=r.energy<.22?'#ff754c':r.energy<.45?'#ffc34b':'#71efae';
 text('energy','Stamina  '+Math.round(r.energy*100)+'%');
 text('pace',lane?(r.energy<.23?'Fatigued':r.pulse>157?'High sway':r.pulse>125?'Settling':'Steady'):Math.round(r.v*3.6)+' km/h');
 if(bonus&&r.loops===1&&remaining<4)ui.iris.style.opacity=clamp((4-remaining)/4,0,1);
 text('distance',ready?c.length+' m  /  lap':remaining+(last?' m to finish':' m to range'));
 let tips='',stage='';
 const gap=r.notice;
 hide('split',!gap||gap.until<r.time||done);
 if(gap)text('split','L'+Math.ceil(gap.n/5)+'   ·   Split '+((gap.n-1)%5+1)+'/5   ·   '+(gap.gap===0?'Level':abs(gap.gap).toFixed(2)+' s '+(gap.gap<0?'ahead':'behind')));
 if(ready){
  if(countdown)stage='Start in '+Math.ceil(countdown);
  else if(pair())stage=armed[i]?'Ready   ·   Waiting for P'+(2-i):push+'   ·   Ready up';
 }else if(ski){
  text('cam',views[prefs.views[i]]+'  ·  '+(p?'Y':i?'M':'V'));
  const technique=abs(r.x)>2.5?'Soft snow':r.tuck>.56?'Downhill tuck':r.energy<.22&&r.effort>.15?'Fatigued':r.effort<.18?'Recovering':r.climb>.36?'Climbing':r.effort>.82?'Sprint skate':'Cruising';
  const grade=Nordic.path(r).at(r.d).grade;
  text('technique',technique+'   '+(grade>.02?'+':'')+Math.round(grade*100)+'%');
  if(bonus)stage='Penalty   ·   '+r.loops+' left   ·   '+remaining+' m';
  else if(remaining<=40)stage=last?'Finish in '+remaining+' m':'Range in '+remaining+' m   ·   '+steady+' to recover';
  else if(r.d<32)stage=last?'Final lap   ·   Race to the finish':c.name+'   ·   Standing next';
  else if(r.energy<.22&&r.effort>.17&&!r.tuck)stage='Low stamina   ·   '+steady+' to recover';
  tips=(p?'Stick':i?'← →':'A D')+'  Steer   •   Hold '+push+'  Push   •   '+steady+'  Recover';
 }else if(lane){
  const leave=r.phase==='leave',shot=r.shots.at(-1);
  const w=innerWidth/runs.length,px=w/(2*rangeWidth(w/innerHeight)),a=leave?shot:Nordic.aim(r);
  ui.scope.style.setProperty('--ax',a.x*px+'px');ui.scope.style.setProperty('--ay',-a.y*px+'px');
  ui.scope.style.setProperty('--lens',1.31*px+'px');
  ui.scope.style.setProperty('--show',leave?String(clamp((r.flash-.03)*5,0,1)):'1');
  hide('impact',!shot||r.flash<=0);
  if(shot&&r.flash>0){
   ui.impact.style.background=shot.hit<0?'#fe512c':'#008e85';
  }
  const hits=r.plates.filter(Boolean).length;
  stage=leave?hits+' / 5 hits   ·   '+(r.rule==='time'?'+'+(5-hits)*Nordic.penalty+' s':r.loops+' penalty loops'):
   'Standing   ·   '+(5-r.shots.length)+' shots left';
  text('round','RANGE  '+r.lap+'   /   '+r.stops);
  text('bolt',leave?'Range complete':r.reload>0?'Reloading   '+r.reload.toFixed(1)+' s':r.loaded?'Ready':load+'   ·   Reload');
  [...ui.dots.children].forEach((o,j)=>o.className=r.shots[j]?r.shots[j].hit>=0?'hit':'miss':'');
  ui.breath.firstElementChild.style.width=100*r.air+'%';
  text('breathText',r.empty?'Release to breathe':r.focus>.38?'Holding breath':'Breath available');
  text('feedback',r.flash>0?(r.lastHit?'HIT':r.rule==='loop'?'+1 LOOP':'+4 s'):'');
  tips=(p?'Stick':i?'Arrows':'Mouse / WASD')+'  Aim   •   '+steady+'  Steady   •   '+(p?'ZR':push)+'  Fire   •   '+load+'  Reload';
 }else if(done)stage='Finished   ·   '+fmt(Nordic.time(r))+(other&&other.phase!=='done'?'   ·   Waiting for P'+(2-i):'');
 else stage='Range '+r.lap+'   ·   Standing';
 text('stage',stage);hide('stage',!stage);text('instructions',tips);
}
function tick(now){
 const elapsed=clamp((now-previous)/1000,0,.15);previous=now;
 const inputs=poll(now);
 if(!menu.open&&!results.open){
  bank+=elapsed;visualTime+=elapsed;
  while(bank>=Nordic.dt){
   bank-=Nordic.dt;
   if(countdown){
    const was=Math.ceil(countdown);countdown=max(0,countdown-Nordic.dt);
    if(!countdown)launch();else if(Math.ceil(countdown)!==was)tone(590,590,.15,.07);
    continue;
   }
   runs.forEach((r,i)=>{
    const last=Math.floor(r.stroke*2),beat=r.beat,loading=r.reload>0;
    Nordic.step(r,inputs[i]);
    if(last!==Math.floor(r.stroke*2)&&r.tuck<.6)noise(.22,pair()?.052:.085,3500);
    if(r.phase==='shoot'&&beat>r.beat)tone(87,48,.18,.05+.055*(r.pulse-95)/90);
    if(loading&&r.loaded)tone(660,880,.069,.04,'triangle');
   });
   if(pair())Nordic.compare(...runs);
   if(runs.every(r=>r.phase==='done')){finish();break}
  }
  hud();draw(runs,visualTime,prefs.views);
 }
 requestAnimationFrame(tick);
}
reset();requestAnimationFrame(tick);
