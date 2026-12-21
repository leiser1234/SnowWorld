'use strict';
function readSave(key, fallback){
 try{return JSON.parse(localStorage.getItem('sws.1.'+key))??fallback}catch{return fallback}
}
function saveGame(key,value){
 try{localStorage.setItem('sws.1.'+key,JSON.stringify(value));return true}catch{return false}
}
const prefs=readSave('prefs',{}),records=readSave('records',{});
const gamepads=SnowRemote.connected;
let discipline=Slide.sports[prefs.discipline]?prefs.discipline:0;
let mode=prefs.duo?'team':'solo',cup=null,leg=0;
const keyFor=()=> run.course.id+'/'+(run.duo?'team':'solo')+(discipline?'/'+run.sport.name:'');
const savePrefs=()=>saveGame('prefs',{duo:mode==='team',view,discipline,course:Slide.index});
const owner=()=>cup?.order[leg+Number(run.finish!==null)]??0;
const currentPad=()=>SnowRemote.forTurn(pads,owner());
const playerName=i=>'Player '+(i+1);
const heatName=i=>playerName(cup.order[i])+'  ·  Heat '+(i<2?1:2);
const locked=()=>cup&&(leg>0||run.phase!=='ready');
const fmt=cs=>Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0');
const km=v=>Math.round(v*3.6);
const text=(id,str)=>{const el=$(id);if(el.textContent!==String(str))el.textContent=str};
showCourse(prefs.course??1);
let run=Slide.create(mode==='team',discipline), view=views[prefs.view]?prefs.view:0;
let pads=gamepads(), prev=new Map(),restart=SnowRemote.reader(),keys=new Set();
let queued={},bank=0,flashUntil=0,previousTime=0,progress=0,waiting=[0,0],teamStart=false;
const menu=$('menu');
function samplePads(){
 const active=gamepads(),driver=currentPad();
 const replaced=driver&&driver.index!==SnowRemote.forTurn(active,owner())?.index;
 const crewLost=run.duo&&pads[1]&&pads[1].index!==active[1]?.index;
 if((run.phase==='push'||run.phase==='run')&&(replaced||crewLost))pause(true);
 pads=active;
}
function selectMode(name){
 if(locked())return;
 mode=name;
 if(mode==='team')discipline=0;
 cup=mode==='match'?Slide.contest():null;
 leg=0;reset();
}
function changeSport(step){
 if(locked()||mode==='team')return;
 discipline=(discipline+step+Slide.sports.length)%Slide.sports.length;
 reset();
}
function changeCourse(){
 if(menu.open||locked()||run.phase!=='ready'||teamStart)return;
 showCourse((Slide.index+1)%Slide.courses.length);
 reset();
}
function nextHeat(){
 if(cup&&leg<3)leg++;
 else if(cup){cup=Slide.contest();leg=0}
 reset();
}
function reset(){
 run=Slide.create(mode==='team',discipline);savePrefs();
 flashUntil=bank=progress=0;teamStart=false;waiting=[0,0];
 $('result').hidden=true;queued={};restart=SnowRemote.reader();
 for(const m of ['team','solo','match'])$(m).classList.toggle('active',mode===m);
 $('sport').hidden=mode==='team';
 text('venue','SNOWWORLD  /  '+Slide.name.toUpperCase());
 $('snow').setAttribute('aria-label',Slide.name+' '+run.sport.name+' track');
 text('sport',run.sport.name+'  ›');
 text('sportTitle','SNOWWORLD  /  '+run.sport.name.toUpperCase());
 text('clockTitle',cup?'P'+(owner()+1)+'  ·  HEAT '+(leg<2?1:2):run.duo?'CO-OP':'SOLO');
}
function changeView(){
 view=(view+1)%views.length;
 savePrefs();
 if(run.phase==='ready')flash(views[view]+' camera after loading');
}
function flash(msg,seconds=2.2){
 text('flash',msg);flashUntil=performance.now()+seconds*1000;
}
function help(){
 text('devices',pads.length+' gamepad'+(pads.length===1?'':'s')+' connected  ·  '+(cup?'Competition':run.duo?'Co-op':'Solo'));
 text('weight',run.duo?'Left stick':'Right stick');
 text('reset',locked()?'End match':'Back to start');
 text('help',cup?'Two heats per player. Lowest combined time wins. The slower player goes first in heat 2. With two controllers each player uses their own. With one controller, pass it to the indicated player.':run.duo?'Both players must take a stride to start. Controller 1 drives. Controller 2 handles weight and braking. With one pad, use the arrows for the brakeman. Both keyboard columns work together.':
 'In solo, the brakeman runs and loads with you. Use both keyboard columns or one controller to drive, shift weight and brake.');
 const n=pads[0]?SnowRemote.binding(pads[0]):9;
 if(cup){text('extra','C / Y changes camera. Esc / − pauses. No restarts during competition.');return}
 text('extra','C / Y changes camera. Esc / − pauses. Hold T'+(n===null?'':' or #'+n)+' for 0.6 s to restart. Switch modes with M / D-pad at the start.');
}
function pause(open){
 if(open&&!menu.open){help();menu.showModal()}
 else if(!open&&menu.open)menu.close();
 keys.clear();queued={};bank=progress=0;keyboardHold=null;
}
function action(name){
 if(name==='pause'){pause(!menu.open);return}
 if(menu.open)return;
 if(name==='view')changeView();
 if(name==='mode'&&run.phase==='ready')selectMode(mode==='solo'?'team':mode==='team'?'match':'solo');
 if(name==='go'){
  if(run.finish!==null){nextHeat();return}
  if(run.phase==='ready'&&run.duo)teamStart=true;
  else if(run.phase==='ready')queued.start=true;
  else if(run.phase==='push')loadPress(0);
 }
}
function loadPress(i){
 if(run.phase!=='push'||run.crew[i].load!==null)return;
 if(run.d<24){flash('Keep running  ·  Load at 40 m',1);return}
 (queued.loads??=[])[i]=true;
}
function stride(i,side){
 if(i&&!run.duo||!['ready','push'].includes(run.phase))return;
 if(run.duo&&run.phase==='ready'){
  teamStart=true;waiting[i]=side;
  if(waiting.every(Boolean))queued.steps=waiting.slice();
 }else (queued.steps??=[])[i]=side;
}
$('settings').onclick=()=>pause(true);
$('close').onclick=$('resume').onclick=()=>pause(false);
$('reset').onclick=()=>{pause(false);cup=null;leg=0;selectMode(mode)};
$('again').onclick=nextHeat;
$('go').onclick=()=>action('go');$('view').onclick=()=>action('view');
for(const m of ['team','solo','match'])$(m).onclick=()=>selectMode(m);
$('course').onclick=changeCourse;
$('sport').onclick=()=>changeSport(1);
addEventListener('storage',e=>{if(e.key?.startsWith('snowworld.remote.1.'))restart=SnowRemote.reader()});
menu.oncancel=e=>{e.preventDefault();pause(false)};
let keyboardHold=null;
addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
 const k=e.code;
 if(k==='Escape'){e.preventDefault();action('pause');return}
 if(menu.open)return;
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter'].includes(k))e.preventDefault();
 keys.add(k);
 if(k==='Space'||k==='Enter')action('go');
 if(k==='KeyK')changeCourse();
 if(k==='KeyM')action('mode');
 if(k==='KeyC')action('view');
 if(k==='KeyT'&&!cup)keyboardHold=performance.now();
 if(k==='KeyS'&&run.phase==='ready')changeSport(1);
 if(k==='KeyA'||k==='KeyD')stride(0,k==='KeyA'?-1:1);
 if(k==='ArrowLeft'||k==='ArrowRight')stride(1,k==='ArrowLeft'?-1:1);
 if(k==='ArrowUp'&&run.duo)loadPress(1);
});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyT')keyboardHold=null});
addEventListener('blur',()=>{keyboardHold=null;keys.clear();if(run.phase==='push'||run.phase==='run')pause(true)});
function axis(p,i){
 const n=p?.axes[i]||0;
 return Math.sign(n)*clamp((abs(n)-.12)/.88,0,1);
}
function poll(now){
 samplePads();
 const next=new Map();
 const enabled=!menu.open&&!document.hidden;
 const retry=restart(currentPad(),now,enabled&&!cup);
 progress=max(retry.progress,keyboardHold===null?0:(now-keyboardHold)/600);
 if((retry.fire||progress>=1)&&enabled&&!cup){keyboardHold=null;reset();flash('Back at the start',1)}
 const active=currentPad();
 pads.slice(0,2).forEach((p,slot)=>{
  const i=run.duo?slot:0;
  const btn=p.buttons.map(SnowRemote.down),old=prev.get(p.index)||btn;
  const tap=n=>btn[n]&&!old[n]&&(i!==0||n!==retry.button);
  next.set(p.index,btn);
  // Sample the waiting controller too, but never act on its taps or axes.
  if(!run.duo&&p.index!==active?.index)return;
  if(!i&&tap(8)){action('pause');return}
  if(menu.open||!enabled)return;
  if(!i){
   if(tap(2))action('view');
   if(run.phase==='ready'&&!locked()){
    if(tap(3))changeCourse();
    if(tap(14)||tap(15)){
     const modes=['solo','team','match'];
     selectMode(modes[(modes.indexOf(mode)+(tap(15)?1:2))%3]);
    }
    if(tap(12)||tap(13))changeSport(tap(13)?1:-1);
   }
   if(tap(1))action('go');
  }else if(tap(1))loadPress(1);
  if(tap(6))stride(i,-1);
  if(tap(7))stride(i,1);
 });
 prev=next;
 const pilot=active,brakeman=run.duo?pads[1]:pilot;
 const axes=(a,b)=>Number(keys.has(b))-Number(keys.has(a));
 return {steer:axes('KeyA','KeyD')||axis(pilot,0),lean:axes('ArrowLeft','ArrowRight')||axis(brakeman,run.duo?0:2),
 brake:keys.has('ArrowDown')||(!run.duo&&keys.has('KeyR'))?1:brakeman?.buttons[5]?.value||0};
}
function result(){
 const old=records[keyFor()],best=!old||run.finish<old.time;
 let saved=true;
 if(best){
  records[keyFor()]={time:run.finish,splits:run.splits.slice()};
  saved=saveGame('records',records);
 }
 if(cup)cup.submit(run);
 text('finishTitle',cup?heatName(leg):run.sport.name.toUpperCase()+'  /  '+(run.duo?'CO-OP':'SOLO'));
 text('total',fmt(run.finish));
 text('record',best?(saved?'New personal best':'Best this visit'):'Personal best  '+fmt(old.time));
 const lines=['Push   '+km(run.pushSpeed)+' km/h','Top speed   '+km(run.peak)+' km/h',
 'Wall hits   '+run.hits,'Strides   '+(run.duo?run.crew.map(c=>c.steps).join(' / '):run.crew[0].steps)];
 if(cup){
  const a=cup.total(0),b=cup.total(1);
  const verdict=a===b?'Tie game':playerName(a<b?0:1)+' wins';
  text('record',leg===3?verdict:leg===2?'Time to beat  '+fmt(cup.total(cup.order[2])):'Next up  ·  '+heatName(leg+1));
  lines.splice(0,lines.length,...cup.runs.map((list,p)=>'P'+(p+1)+'   '+(list.length?list.map(r=>fmt(r.time)).join(' + '):'—')+(list.length===2?' = '+fmt(cup.total(p)):'')));
 }
 $('stats').replaceChildren(...lines.map(line=>{const div=document.createElement('div');div.textContent=line;return div}));
 text('again',(pads.length?'A':'Space')+'  ·  '+(cup?(leg===3?'New match':playerName(owner())+' to start'):'Back to start'));
 $('result').hidden=false;
}
function advance(input){
 const n=run.splits.length,hits=run.hits,speed=run.v,phase=run.phase;
 Slide.step(run,input);
 if(run.hits>hits){
  if(run.finish===null&&flashUntil<=performance.now())flash('Wall hit  ·  −'+km(speed-run.v)+' km/h',1.1);
  for(const p of run.duo?pads.slice(0,2):[currentPad()].filter(Boolean)){
   try{p.vibrationActuator?.playEffect('dual-rumble',{duration:150,weakMagnitude:.35,strongMagnitude:run.impact})?.catch(()=>{})}catch{}
  }
 }
 if(phase==='push'&&run.phase==='run')flash('Push  ·  '+km(run.pushSpeed)+' km/h  ·  '+(run.crew.some(c=>c.auto)?'Auto load':'Loaded'));
 if(n!==run.splits.length){
  if(run.finish!==null){flashUntil=0;result()}
  else{
   const a=run.splits[n],b=records[keyFor()]?.splits[n];
   const delta=cup?cup.difference(n,a,b):b==null?null:a-b;
   const ref=cup?['best','P1','heat 1','combined'][leg]:'best';
   flash('Split '+(n+1)+'   •   '+fmt(a)+(delta===null?'':'   '+(delta<0?'−':'+')+(abs(delta)/100).toFixed(2)+' vs '+ref),2.6);
  }
 }
}
function cue(i){
 const c=run.crew[i],pad=i?pads[i]:currentPad(),label=run.duo?(i?'P2  ':'P1  '):'';
 if(c.load!==null)return label+'Loaded';
 if(run.d>=40)return label+'Load  '+(pad?'A':i?'↑':'Space');
 const next=c.last>=0?0:1;
 return label+(pad?['ZL','ZR'][next]:i?['←','→'][next]:['A','D'][next])+'  ·  '+c.steps;
}
function hud(now){
 const ready=run.phase==='ready',push=run.phase==='push',p=!!pads[0];
 const c=Slide.curves.find(c=>c.b>run.d);
 const name=run.finish!==null?'Finish':ready?Slide.name:push?'Push start':c?
  String(c.i+1).padStart(2,'0')+'  '+c.name:'Finish straight';
 text('section',name);
 text('time',fmt(run.finish??Math.floor(run.time*100)));
 $('bankAngle').hidden=run.phase!=='run';
 if(run.phase==='run'){
  const angle=abs(Slide.surface(Slide.at(run.d),run.q).roll)*180/PI;
  text('bankAngle','BANK  '+Math.round(angle)+'°  ·  '+run.loadG.toFixed(1)+' G');
 }
 text('speed',km(run.v));$('gauge').style.setProperty('--fill',100*run.v/run.cap+'%');
 $('progress').firstElementChild.style.width=min(100,100*run.d/Slide.length)+'%';
 $('flash').hidden=now>=flashUntil;
 $('hold').hidden=progress<=0;
 if(progress>0)text('hold','Restart  '+Math.round(progress*100)+'%');
 $('ready').hidden=!ready||teamStart;
 $('course').hidden=!ready||teamStart||!!locked();
 if(!$('course').hidden)text('course',(p?'X':'K')+'  ·  Course  ›');
 $('action').hidden=false;
 $('action').classList.toggle('green',push&&run.d>=40);
 $('view').querySelector('span').textContent=views[view];
 let tips='';
 if(ready&&!teamStart){
  $('action').hidden=true;
  $('go').querySelector('span').textContent=p?'A':'Space';
  $('choices').hidden=!!locked();
  const best=records[keyFor()];
  text('details',Slide.length.toLocaleString('en-US')+' m   •   '+Slide.curves.length+' curves   •   '+(best?'Best '+fmt(best.time):Math.round(-Slide.at(Slide.length).y)+' m drop'));
  tips=run.duo?'P1  '+(p?'ZL / ZR':'A / D')+'   •   P2  '+(pads[1]?'ZL / ZR':'← / →')+'   •   Both run':
   (p?'D-pad  Mode    •    −  Controls':'M  Mode    •    Esc  Controls');
  if(cup){
   text('details',heatName(leg)+'  •  '+run.sport.name);
   tips=(pads.length>1?'Controller '+(owner()+1):pads.length?'Shared controller':'Keyboard')+'  •  '+(leg?'Take your first stride':p?'↑ ↓  Sport':'S  Sport');
  }else if(!run.duo)tips=p?'← →  Mode   •   ↑ ↓  Sport   •   −  Controls':'M  Mode    •    S  Sport    •    Esc  Controls';
 }else if(ready){
  text('action',waiting[0]?'Waiting for brakeman':waiting[1]?'Waiting for pilot':'Both players take a stride');
  tips='Pilot  '+(p?'ZL / ZR':'A / D')+'   •   Brakeman  '+(pads[1]?'ZL / ZR':'← / →');
 }else if(push){
  text('action',(run.duo?cue(0)+'     |     '+cue(1):cue(0))+'   •   '+Math.floor(run.d)+' m');
  tips=run.d>=40?'Load now!':'Alternate  '+(p?'ZL / ZR':'A / D')+(run.duo?'  +  '+(pads[1]?'ZL / ZR':'← / →'):'')+'   •   Load at 40 m';
 }else if(run.finish===null){
  const direction=c&&c.dir>0?'RIGHT  →':'←  LEFT';
  text('action',run.brake>.2?'Braking':run.scrub>.1?'Wall scrub':!c?'Finish straight':(c.a>run.d?Math.ceil(c.a-run.d)+' m   ':'')+direction);
  tips=run.d<160?(p?'Left stick':'A / D')+'  Steer    •    '+(run.duo&&pads[1]?'P2 stick':!run.duo&&p?'Right stick':'← / →')+'  Lean':
   run.duo?'P2   '+(run.lean<-.1?'Leaning left':run.lean>.1?'Leaning right':'Centered'):'';
 }else $('action').hidden=true;
 text('tips',tips);
}
function tick(now){
 const elapsed=clamp((now-previousTime)*.001,0,.14);previousTime=now;
 const held=poll(now);
 if(!menu.open){
  bank+=elapsed;
  while(bank>=Slide.dt){
   advance({...held,...queued});queued={};bank-=Slide.dt;
  }
  hud(now);draw(run,view);
 }else help();
 requestAnimationFrame(tick);
}
document.querySelectorAll('#progress i').forEach((o,i)=>o.style.left=(i+1)*100/6+'%');
reset();requestAnimationFrame(tick);
