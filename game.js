'use strict';
const read=(key,fallback,session=false)=>{
 try{return JSON.parse((session?sessionStorage:localStorage).getItem('swr.1.'+key))??fallback}catch{return fallback}
};
function write(key,data,session=false){
 try{(session?sessionStorage:localStorage).setItem('swr.1.'+key,JSON.stringify(data));return true}catch{return false}
}
let prefs=read('prefs',{id:0,night:false,strict:false});
let track=tracks[prefs.id]||tracks[0],free=false,pair=false,state='menu',beforePause='menu',racers=[];
let timer=0,simTime=0,doneTime=0,dirty=true,storageOK=true;
const allBests=read('records',{}),sessionBests=read('session',{},true);
const padSlots=[null,null],pads=[null,null],keys=new Set(),pressed=new Set();
let padLast=[[],[]],padTap=[[],[]],padMode=false;
// Revised gates get a fresh leaderboard without deleting earlier records.
const keyFor=r=>['v3/','','v2/'][track.type]+[track.id,prefs.strict?'dq':'time',r.index].join('/');
const timeString=t=>{
 if(t==null)return '—';
 const n=Math.round(t*100);
 return Math.floor(n/6000)+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0');
};
function delta(diff){
 const value=Math.round(diff*100)/100;
 return '<strong class="'+(value<=0?'good':'bad')+'">'+(value<0?'−':value>0?'+':'')+Math.abs(value).toFixed(2)+'</strong>';
}
function sound(f,d=.12,end=f){
 if(!audio)return;
 const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
 osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(end,t+d);
 gain.gain.setValueAtTime(.056,t);gain.gain.exponentialRampToValueAtTime(.0001,t+d);
 osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(t+d);
}
let audio;
function unlock(){
 if(!window.AudioContext)return;
 audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
}
document.addEventListener('pointerdown',unlock);
const dialog=$('options');
function setupSkis(){
 for(const p of players){
  p.trace.geometry.setDrawRange(0,0);
  for(const {ski} of p.legs){
   ski.scale.z=track.ski.length;ski.children[1].material=mat(track.ski.color);
  }
 }
}
function selectTrack(id){
 track=tracks[(id+tracks.length)%tracks.length];prefs.id=track.id;
 buildResort(track,free);setupSkis();
 racers=[racer(track,0,false)];racers[0].z=-4;racers[0].y=track.height(0,-4);
 const fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
 $('name').textContent=track.name;$('event').textContent=track.ski.name;
 $('number').textContent=String(track.id+1).padStart(2,'0')+' / '+String(tracks.length).padStart(2,'0');
 $('km').textContent=(track.distance/1000).toFixed(2)+' km';
 $('drop').textContent=fmt.format(track.drop)+' m';$('gates').textContent=free?'—':track.gates.length;
 const pts=Array.from({length:81},(_,i)=>{
  const z=track.length*i/80;
  return (i*115/80)+','+(3-44*track.height(track.center(z),z)/track.drop);
 }).join(' ');
 $('profile').innerHTML='<polygon points="0,50 '+pts+' 115,50" fill="#4be9d32d"/><polyline points="'+pts+'" fill="none" stroke="#6ffce1" stroke-width="2.4"/>';
 refresh();dirty=true;
}
function refresh(){
 write('prefs',prefs);
 $('night').classList.toggle('on',prefs.night);$('night').setAttribute('aria-pressed',prefs.night);
 $('dark').checked=prefs.night;$('penalty').value=prefs.strict?'out':'time';
 $('ruleHelp').textContent=prefs.strict?'One miss ends the race. In a duel the other skier wins.':'Every miss adds two seconds to the split and finish times.';
 for(const [id,selected] of [['format',+free],['count',+pair],['dots',track.id]]){
  [...$(id).children].forEach((b,i)=>{b.classList.toggle('selected',i===selected);b.setAttribute('aria-pressed',i===selected)});
 }
 $('record').innerHTML=free?'Explore the whole mountain without gates or timing.':
  (pair?['P1 best','P2 best']:['Personal best','Session']).map((t,i)=>{
   const record=(!pair&&i?sessionBests:allBests)[keyFor({index:pair?i:0})];
   return '<span>'+t+' &nbsp;<strong>'+timeString(record?.time)+'</strong></span>';
  }).join('');
 $('launch').querySelector('span').textContent=free?'Free ski':'Start race';
 $('launch').querySelector('kbd').textContent=padMode?'A':'Enter';
 const count=pads.filter(Boolean).length;
 $('device').textContent=count?count+' controller'+(count>1?'s':'')+' connected'+(pair&&count===1?' · P2 keyboard':''):pair?'Two keyboard layouts':'Keyboard ready';
 $('shortcut').textContent=padMode?'D-pad  Change course     •     B  Players     •     Y  Mode     •     −  Settings':'←  →   Course     ·     P   Players     ·     F   Mode     ·     Esc   Controls';
 $('devices').textContent=pads.map((pad,i)=>'P'+(i+1)+'   '+(pad?'Pad '+(pad.index+1)+' · '+pad.id:'Keyboard')).join('  /  ');
}
function night(on){
 prefs.night=on;lighting(on);refresh();dirty=true;
}
function setFree(v){if(free!==v){free=v;selectTrack(track.id)}}
function setPair(v){pair=v;refresh()}
for(const c of tracks){
 const btn=document.createElement('button');btn.title=c.name;btn.setAttribute('aria-label',c.name);
 btn.onclick=()=>selectTrack(c.id);$('dots').append(btn);
}
$('prev').onclick=()=>selectTrack(track.id-1);$('next').onclick=()=>selectTrack(track.id+1);
for(const [i,b] of [...$('format').children].entries())b.onclick=()=>setFree(!!i);
for(const [i,b] of [...$('count').children].entries())b.onclick=()=>setPair(!!i);
$('night').onclick=()=>night(!prefs.night);$('dark').onchange=()=>night($('dark').checked);
$('penalty').onchange=()=>{if(beforePause==='menu'){prefs.strict=$('penalty').value==='out';refresh()}};
function lane(r){
 const div=document.createElement('section');div.className='lane';
 div.innerHTML='<div class="top"><b>P'+(r.index+1)+' &nbsp; / &nbsp; '+track.name+'</b><div class="clock"></div><div class="gate"></div><div class="next"></div><div class="progress" '+(free?'hidden':'')+'>'+'<i></i>'.repeat(5)+'</div></div><div class="split" hidden></div><div class="signal"></div><div class="speed"><strong></strong><small> km/h</small><div></div></div><div class="hint"></div>';
 $('panes').append(div);r.el=div;
}
function clearInput(){keys.clear();pressed.clear();padTap=[[],[]]}
function start(){
 if(dialog.open)dialog.close();
 clearInput();document.activeElement?.blur();$('lobby').hidden=true;$('competition').hidden=false;
 $('panes').replaceChildren();
 racers=Array.from({length:pair?2:1},(_,i)=>racer(track,i,free));
 setupSkis();for(const r of racers)lane(r);
 state=free?'run':'countdown';timer=free?0:3;simTime=doneTime=0;dirty=true;
 if(!free)sound(380);
 hud();
}
function home(){
 if(dialog.open)dialog.close();
 clearInput();$('lobby').hidden=false;$('competition').hidden=true;
 state='menu';selectTrack(track.id);
}
function pause(){
 if(dialog.open||state==='finish')return;
 clearInput();beforePause=state;state='paused';
 $('results').hidden=true;$('config').hidden=false;
 $('dialogTitle').textContent=beforePause==='menu'?'Settings':'Paused';
 $('resume').textContent=beforePause==='menu'?'Done':'Resume';
 $('again').hidden=$('home').hidden=beforePause==='menu';
 $('rule').hidden=free;$('penalty').disabled=beforePause!=='menu';
 refresh();if(free)$('ruleHelp').textContent='Free skiing is untimed.';
 dialog.showModal();$('resume').focus();
}
function resume(){
 if(state==='results'){start();return}
 dialog.close();state=beforePause;clearInput();dirty=true;document.activeElement?.blur();
}
$('launch').onclick=start;$('pause').onclick=$('settings').onclick=pause;
$('resume').onclick=resume;$('again').onclick=start;$('home').onclick=home;
$('close').onclick=()=>state==='results'?home():resume();
dialog.oncancel=e=>{e.preventDefault();$('close').click()};
function results(){
 state='results';$('countdown').textContent='';clearInput();
 const dq=racers.find(r=>r.dq);
 let title=free?'Run complete':dq?'Disqualified':'Finish';
 if(pair&&!free){
  const [a,b]=racers,draw=dq?a.dq&&b.dq:Math.round(a.finish*100)===Math.round(b.finish*100);
  title=draw?'Dead heat':(dq?b.dq:a.finish<b.finish)?'Player 1 wins':'Player 2 wins';
 }
 let html='<p>'+track.name+' · '+(free?'Free ski':track.ski.name+(prefs.strict?' · Clean run':' · +2 s per miss'))+'</p>';
 if(!free){
  html+='<table><tr><th>Checkpoint</th>'+racers.map(r=>'<th>Player '+(r.index+1)+'</th>').join('')+'<th>'+(pair?'P1 gap':'vs best')+'</th></tr>';
  for(let i=0;i<6;i++){
   const times=racers.map(r=>i===5?r.finish:r.splits[i]),best=allBests[keyFor(racers[0])];
   const compare=pair?times[1]:i===5?best?.time:best?.splits[i];
   html+='<tr><td>'+(i===5?'Finish':'Split '+(i+1))+'</td>'+times.map(t=>'<td>'+timeString(t)+'</td>').join('')+'<td>'+(times[0]!=null&&compare!=null?delta(times[0]-compare):'—')+'</td></tr>';
  }
  html+='</table>';
 }
 for(const r of racers){
  let summary='P'+(r.index+1)+' · '+Math.round(r.peak*3.6)+' km/h peak';
  if(!free){
   summary+=r.dq?' · Missed gate '+r.next+' · DQ':r.finish==null?' · Won by disqualification':' · '+(r.miss?'+'+(r.miss*2)+' s penalties':'Clean run');
   if(r.finish!=null){
    const id=keyFor(r),entry={time:r.finish,splits:r.splits.slice()};
    if(!allBests[id]||r.finish<allBests[id].time){
     allBests[id]=entry;storageOK=write('records',allBests);
     summary+=' · <b class="good">Personal best</b>';
    }
    if(!sessionBests[id]||r.finish<sessionBests[id].time){
     sessionBests[id]=entry;write('session',sessionBests,true);
     if(allBests[id]!==entry)summary+=' · Session best';
    }
   }
  }
  html+='<p>'+summary+'</p>';
 }
 if(!storageOK)html+='<p>Browser storage unavailable. Records last until reload.</p>';
 $('results').innerHTML=html;$('results').hidden=false;$('config').hidden=true;
 $('dialogTitle').textContent=title;$('resume').textContent=free?'Ski again':'Race again';
 $('again').hidden=true;$('home').hidden=false;dialog.showModal();$('resume').focus();
}
function announce(r,k,lines){
 r.notice={until:simTime+3.9,html:'<small>Split 0'+(k+1)+' &nbsp; '+timeString(r.splits[k])+'</small>'+lines.join('')};
}
function splits(r){
 const k=r.splits.length-1;
 if(pair){
  const other=racers[1-r.index];
  if(other.splits[k]==null)announce(r,k,['<div>First through</div>']);
  else for(const self of racers){
   const rival=racers[1-self.index];
   if(self.splits.length===k+1)announce(self,k,['<div>vs P'+(rival.index+1)+delta(self.splits[k]-rival.splits[k])+'</div>']);
  }
 }else{
  const lines=[];
  for(const [label,records] of [['Personal best',allBests],['Session',sessionBests]]){
   const prev=records[keyFor(r)];
   if(prev)lines.push('<div>'+label+delta(r.splits[k]-prev.splits[k])+'</div>');
  }
  announce(r,k,lines.length?lines:['<div>First timed run</div>']);
 }
 sound(840,.09,960);
}
const layouts=[
 ['KeyA','KeyD','KeyZ','KeyX','KeyR','ShiftLeft','KeyL','KeyY'],
 ['ArrowLeft','ArrowRight','ArrowUp','KeyI','ArrowDown','ShiftRight','KeyO','KeyP']
];
function axis(p,i){
 const v=p?.axes[i]||0;return Math.sign(v)*clamp((Math.abs(v)-.13)/.87);
}
function controller(i){
 const p=pads[i],held=k=>p?.buttons[k]?.pressed||p?.buttons[k]?.value>.42||false,tap=k=>padTap[i][k];
 const [left,right,push,tuck,brake,sharp,jump,stop]=layouts[i];
 return {steer:keys.has(left)-keys.has(right)-axis(p,0),look:-axis(p,2),tilt:-axis(p,3),
  push:pressed.has(push)||tap(6),tuck:keys.has(tuck)||held(7),brake:keys.has(brake)||held(5),
  sharp:keys.has(sharp)||held(skiProfile.sharp),jump:pressed.has(jump)||tap(skiProfile.jump),stop:pressed.has(stop)||tap(skiProfile.stop)};
}
const restartHolds=[0,1].map(()=>SnowRemote.reader(()=>9));
function poll(ms=performance.now()){
 const current=Array.from(navigator.getGamepads?.()||[]).filter(p=>p?.connected!==false&&p);
 let changed=false;
 for(let i=0;i<2;i++){
  const live=current.find(p=>p.index===padSlots[i]);
  if(pads[i]&&!live){
   if((state==='run'||state==='countdown')&&i<racers.length)pause();
   padSlots[i]=null;padLast[i]=[];padTap[i]=[];changed=true;
  }
  pads[i]=live||null;
 }
 for(const p of current){
  if(padSlots.includes(p.index))continue;
  const i=padSlots.indexOf(null);if(i<0)break;
  padSlots[i]=p.index;pads[i]=p;changed=true;
 }
 for(let i=0;i<2;i++){
  const p=pads[i];
  const canRestart=i<racers.length&&['run','countdown','results'].includes(state);
  const retry=restartHolds[i](p,ms,canRestart);
  if(!p)continue;
  const now=p.buttons.map(b=>b.pressed||b.value>.42);
  now[17]=axis(p,0)<-.62;now[18]=axis(p,0)>.62;
  const tap=k=>now[k]&&!padLast[i][k];
  for(let k=0;k<now.length;k++)if(tap(k))padTap[i][k]=true;
  if(now.some(Boolean)&&!padMode){padMode=true;changed=true}
  if(state==='menu'){
   if(tap(14)||tap(17))selectTrack(track.id-1);
   else if(tap(15)||tap(18))selectTrack(track.id+1);
   else if(tap(0)||tap(12))setPair(!pair);
   else if(tap(2)||tap(13))setFree(!free);
   else if(tap(4))night(!prefs.night);
   else if(tap(8)||(!skiProfile.classic&&tap(3)))pause();
   else if(tap(1))start();
  }else if(dialog.open){
   const controls=[...dialog.querySelectorAll('select,input,.actions button')].filter(b=>b.offsetWidth&&!b.disabled);
   const active=document.activeElement,at=controls.indexOf(active);
   if(retry.fire)start();
   else if(tap(0)||tap(8)||(!skiProfile.classic&&tap(3)))$('close').click();
   else if(tap(12)||tap(13)||tap(14)||tap(15))controls[(at+(tap(12)||tap(14)?-1:1)+controls.length)%controls.length].focus();
   else if(tap(1)){
    if(active===$('penalty')){active.selectedIndex=1-active.selectedIndex;active.onchange()}
    else active?.click();
   }
  }else if(i<racers.length&&(state==='run'||state==='countdown')){
   if(tap(8)||(!skiProfile.classic&&tap(3)))pause();else if(retry.fire)start();
  }
  padLast[i]=now;
 }
 if(changed)refresh();
}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||dialog.open)return;
 const k=e.code;
 if(padMode){padMode=false;refresh()}
 if(e.repeat){if(k.startsWith('Arrow')||k==='Space')e.preventDefault();return}
 if(state==='menu'){
  if((k==='Space'||k==='Enter')&&document.activeElement.tagName==='BUTTON')return;
  if(k==='Enter'||k==='Space')start();
  else if(k==='ArrowRight')selectTrack(track.id+1);
  else if(k==='ArrowLeft')selectTrack(track.id-1);
  else if(k==='KeyF')setFree(!free);
  else if(k==='KeyP')setPair(!pair);
  else if(k==='KeyN')night(!prefs.night);
  else if(k==='Escape')pause();else return;
 }else if(state==='run'||state==='countdown'){
  if(k==='Escape')pause();
  else if(k==='KeyT')start();
  else{keys.add(k);pressed.add(k)}
 }else return;
 unlock();e.preventDefault();
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{clearInput();if(state==='run'||state==='countdown')pause()});
function tick(dt){
 if(state==='countdown'){
  const last=timer;timer-=dt;
  if(timer<1e-8){
   state='run';for(const r of racers){r.speed=4.8;r.stroke=.69}
   sound(600,.31,1020);
  }else if(Math.ceil(timer)!==Math.ceil(last))sound(380);
 }else if(state==='run'){
  simTime+=dt;
  racers.forEach((r,i)=>{
   const n=r.splits.length,m=r.miss,finished=r.finish;
   advance(r,track,controller(i),dt,prefs.strict);
   if(r.miss>m)sound(191,.2,85);
   if(r.splits.length>n)splits(r);
   if(finished===null&&r.finish!==null)sound(580,.4,1320);
  });
  if(racers.some(r=>r.dq)||racers.every(r=>r.finish!==null)){
   state='finish';doneTime=racers.some(r=>r.dq)?.52:1.8;
  }
 }else if(state==='finish'){
  doneTime-=dt;simTime+=dt;
  for(const r of racers)if(r.finish!==null)advance(r,track,zeroInput,dt,prefs.strict);
  if(doneTime<=0)results();
 }
 pressed.clear();padTap=[[],[]];
}
function setText(el,v){if(el.textContent!==v)el.textContent=v}
function hud(){
 setText($('countdown'),state==='countdown'?String(Math.ceil(timer)):!free&&state==='run'&&simTime<.62?'GO!':'');
 for(const r of racers){
  const node=s=>r.el.querySelector(s),finish=r.finish!==null,controllerOn=!!pads[r.index];
  setText(node('.clock'),free?track.ski.name:timeString(elapsed(r)));
  setText(node('.gate'),free?Math.max(0,Math.round(track.distance-track.along(r.z)))+' m left':
   (r.next-r.miss)+' / '+track.gates.length+' gates'+(r.miss?(r.dq?' · DQ':' · +'+r.miss*2+' s'):''));
  const target=track.gates[r.next];
  if(!free&&target&&!finish&&!r.dq){
   const projected=r.x+Math.tan(r.a)*(target.z-r.z);
   const marker=clearsGate(target,projected)?'◆':projected<target.x?'◀':'▶';
   const line=target.combo?' · '+target.lineIndex+'/5':'';
   const cue=target.pass?(target.pass>0?'Pass left':'Pass right')+line:'Gate '+(r.next+1);
   setText(node('.next'),marker+'  '+cue+' · '+Math.ceil(hypot((target.poleX??target.x)-r.x,target.z-r.z))+' m');
  }else setText(node('.next'),'');
  node('.progress').querySelectorAll('i').forEach((el,i)=>el.classList.toggle('past',i<r.splits.length));
  const popup=node('.split');popup.hidden=!r.notice||r.notice.until<simTime||finish;
  if(!popup.hidden&&r.notice!==r.lastNotice){popup.innerHTML=r.notice.html;r.lastNotice=r.notice}
  setText(node('.signal'),r.dq?'Disqualified':finish?'Finish':r.gateFlash?.until>r.clock&&!r.gateFlash.hit?'Missed gate  +2 s':'');
  setText(node('.speed strong'),String(Math.round(r.speed*3.6)));
  setText(node('.speed div'),finish?'Finished':r.air>.07?'Airborne':r.stop?'Hockey stop':r.sharp>.4?'Sharp turn':r.brake>.35?'Pizza brake':r.tuck>.52?'Tuck':track.ski.name);
  const hint=node('.hint');
  hint.hidden=finish||r.dq||r.started&&r.speed>.3&&simTime>6;
  if(!hint.hidden)setText(hint,!r.started||r.speed<.3?'Push off with '+(controllerOn?'LZ':r.index?'↑':'Z'):
    controllerOn?'LZ  Push   ·   RZ  Tuck   ·   R  Brake   ·   B  Carve':r.index?'← → Steer  ·  I Tuck  ·  ↓ Brake':'A D Steer  ·  X Tuck  ·  R Brake  ·  Shift Carve');
 }
}
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.35,1900/innerWidth));
 renderer.setSize(innerWidth,innerHeight,false);dirty=true;
}
window.addEventListener('resize',resize);
function paint(){
 const menu=state==='menu'||state==='paused'&&beforePause==='menu',duel=!menu&&pair;
 const vertical=innerWidth<=730;
 const w=innerWidth/(duel&&!vertical?2:1),h=innerHeight/(duel&&vertical?2:1);
 for(const [i,p] of players.entries()){
  p.root.visible=!!racers[i];p.trace.visible=!!racers[i]&&!menu;
  if(racers[i]){
   pose(racers[i],track,simTime);
   if(!menu)tracksBehind(racers[i],track);
  }
 }
 renderer.setScissorTest(true);
 for(const [i,r] of racers.entries()){
  const x=vertical?0:i*w,y=vertical&&duel?(1-i)*h:0;
  renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h);renderer.clear();
  view(track,r,menu,w,h);
  for(const [j,p] of players.entries()){
   const o=racers[j];
   p.root.visible=j===i||!!o&&hypot(o.x-r.x,o.z-r.z)>1.45&&o.z>r.z-1.1;
  }
  renderer.render(scene,camera);
 }
 renderer.setScissorTest(false);dirty=false;
}
let last=performance.now(),debt=0;
function frame(now){
 const dt=clamp((now-last)/1000,0,.2);last=now;poll(now);
 if(['run','countdown','finish'].includes(state)){
  debt+=dt;
  while(debt>=1/120){tick(1/120);debt-=1/120}
  hud();dirty=true;
 }
 if(dirty)paint();
 requestAnimationFrame(frame);
}
resize();lighting(prefs.night);selectTrack(track.id);paint();requestAnimationFrame(frame);
