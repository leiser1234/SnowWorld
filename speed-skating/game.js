'use strict';
const read=(key, fallback, session=false)=>{
 try{return JSON.parse((session?sessionStorage:localStorage).getItem('sws.1.'+key))??fallback;}catch{return fallback;}
};
function write(key, data, session=false){
 try{(session?sessionStorage:localStorage).setItem('sws.1.'+key, JSON.stringify(data)); return true;}catch{return false;}
}

// mode: 0 = 1P Practice, 1 = 1P vs Robots, 2 = 2P 1v1 Split
let prefs=read('prefs', {id:0, night:false, strict:false, split:'side', mode:1});
let track=tracks[prefs.id]||tracks[0];
let state='menu', beforePause='menu';
let skaters=[], humanCount=1;
let timer=0, simTime=0, doneTime=0, dirty=true, storageOK=true;
const allBests=read('records', {}), sessionBests=read('session', {}, true);

const padSlots=[null, null], pads=[null, null], keys=new Set(), pressed=new Set();
let padLast=[[], []], padTap=[[], []], padMode=false;

const keyFor=r=>[track.id, prefs.strict?'strict':'std', r.index].join('/');
const timeString=t=>{
 if(t==null)return '—';
 const n=Math.round(t*100);
 return Math.floor(n/6000)+':'+String(Math.floor(n/100)%60).padStart(2, '0')+'.'+String(n%100).padStart(2, '0');
};
function deltaHtml(diff){
 const v=Math.round(diff*100)/100;
 return '<strong class="'+(v<=0?'good':'bad')+'">'+(v<0?'−':v>0?'+':'')+Math.abs(v).toFixed(2)+'</strong>';
}

// Web Audio synthesizer (including metallic clap-skate clack, blade push, bell, whistle)
let audio;
function unlock(){
 if(!window.AudioContext)return;
 audio??=new AudioContext();
 if(audio.state==='suspended')audio.resume().catch(()=>{});
}
document.addEventListener('pointerdown', unlock);

function tone(f, d=0.11, end=f, type='sine', vol=0.055){
 if(!audio)return;
 const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime;
 osc.type=type;
 osc.frequency.setValueAtTime(f, t);
 osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t+d);
 gain.gain.setValueAtTime(vol, t);
 gain.gain.exponentialRampToValueAtTime(0.0001, t+d);
 osc.connect(gain); gain.connect(audio.destination);
 osc.start(); osc.stop(t+d);
}
function playClapSnap(){
 // Crisp metallic "clack" when the clap-skate spring snaps back onto the blade
 tone(1850, 0.032, 620, 'triangle', 0.065);
 tone(3200, 0.018, 1200, 'square', 0.022);
}
function playSound(ev){
 if(!audio)return;
 if(ev==='clap')playClapSnap();
 else if(ev==='pushGood')tone(290, 0.075, 420, 'triangle', 0.035);
 else if(ev==='push')tone(210, 0.06, 260, 'sine', 0.025);
 else if(ev==='lap')tone(780, 0.09, 940, 'sine', 0.05);
 else if(ev==='bell'){tone(1320, 0.22, 1290, 'triangle', 0.07); setTimeout(()=>tone(1320, 0.28, 1280, 'triangle', 0.07), 160);}
 else if(ev==='finish')tone(620, 0.36, 1240, 'triangle', 0.07);
 else if(ev==='bump')tone(125, 0.12, 68, 'sawtooth', 0.06);
 else if(ev==='fall')tone(160, 0.24, 52, 'sawtooth', 0.075);
 else if(ev==='dq'){tone(2450, 0.16, 2380, 'sine', 0.07); setTimeout(()=>tone(2150, 0.28, 2080, 'sine', 0.07), 180);}
 else if(ev==='warn')tone(320, 0.16, 220, 'sawtooth', 0.05);
}

const dialog=$('options');

function selectEvent(id){
 track=tracks[(id+tracks.length)%tracks.length];
 prefs.id=track.id;
 buildVenue(track);
 lighting(prefs.night, track.spec.indoor);
 configureSkates(track);

 // Hero skater in lobby
 skaters=[makeSkater(track, 0, {total:1})];
 skaters[0].speed=track.type===1 ? 11.5 : 10.5;
 skaters[0].lastFoot=-1; skaters[0].stridePhase=0.66;
 skaters[0].clapLeft=track.type===1 ? 0.85 : 0; // showcase open clap skate in Long Track preview!
 skaters[0].lean=track.type===0 ? 0.55 : 0.22;

 $('eventType').textContent=track.spec.name;
 $('number').textContent=String(track.id+1).padStart(2, '0')+' / '+String(tracks.length).padStart(2, '0');
 $('name').textContent=track.name;
 $('desc').textContent=track.desc;
 $('dist').textContent=track.distance+' m';
 $('laps').textContent=track.laps+' laps';
 $('skateKind').textContent=track.spec.clapSkate ? 'Clap skates' : 'Fixed blade';

 // Draw stylized oval map SVG
 const isLong=track.type===1;
 $('ovalMap').innerHTML=isLong
  ? '<rect x="10" y="9" width="76" height="30" rx="15" fill="none" stroke="#61f5da" stroke-width="3"/><rect x="16" y="14" width="64" height="20" rx="10" fill="none" stroke="#ff5434" stroke-width="1.6" stroke-dasharray="5 3"/><line x1="38" y1="6" x2="38" y2="17" stroke="#fff" stroke-width="2.5"/>'
  : '<rect x="18" y="8" width="60" height="32" rx="16" fill="none" stroke="#ff5434" stroke-width="3.2"/><rect x="26" y="14" width="44" height="20" rx="10" fill="none" stroke="#61f5da" stroke-width="1.6" stroke-dasharray="3 3"/><line x1="48" y1="6" x2="48" y2="16" stroke="#fff" stroke-width="2.5"/>';

 refresh();
 dirty=true;
}

function refresh(){
 write('prefs', prefs);
 $('night').classList.toggle('on', prefs.night);
 $('night').setAttribute('aria-pressed', prefs.night);
 $('dark').checked=prefs.night;
 $('splitLayout').value=prefs.split||'side';
 $('strictRule').value=prefs.strict?'strict':'standard';
 $('ruleHelp').textContent=prefs.strict
  ? 'Strict: instant DQ on hard contact, corner cutting, or skating in the wrong Long Track lane.'
  : 'Standard: Short Track rubbing builds a stability gauge to fall/DQ; Long Track wrong lane adds +2 s.';

 [...$('modeSelect').children].forEach((b, i)=>{
  b.classList.toggle('selected', i===prefs.mode);
  b.setAttribute('aria-pressed', i===prefs.mode);
 });
 [...$('dots').children].forEach((b, i)=>{
  b.classList.toggle('selected', i===track.id);
  b.setAttribute('aria-pressed', i===track.id);
 });

 const pair=prefs.mode===2;
 $('record').innerHTML=prefs.mode===0
  ? '<span>Practice solo · <strong>'+timeString(allBests[keyFor({index:0})]?.time)+'</strong> PB</span><span>Session <strong>'+timeString(sessionBests[keyFor({index:0})]?.time)+'</strong></span>'
  : (pair ? ['P1 best', 'P2 best'] : ['Personal best', 'Session']).map((lbl, i)=>{
     const rec=(!pair&&i ? sessionBests : allBests)[keyFor({index:pair?i:0})];
     return '<span>'+lbl+' &nbsp;<strong>'+timeString(rec?.time)+'</strong></span>';
    }).join('');

 $('launch').querySelector('span').textContent=prefs.mode===0 ? 'Start practice' : prefs.mode===1 ? 'Race vs robots' : 'Start 1v1 split';
 $('launch').querySelector('kbd').textContent=padMode ? 'A' : 'Enter';

 const count=pads.filter(Boolean).length;
 $('device').textContent=count
  ? count+' controller'+(count>1?'s':'')+' connected'+(pair&&count===1?' · P2 keyboard':'')
  : pair ? 'Two keyboard layouts ready' : 'Keyboard ready';
 $('shortcut').textContent=padMode
  ? 'D-pad Event   •   B Mode   •   L Night   •   − Settings'
  : '← → Event   ·   M Mode   ·   N Night   ·   Esc Controls';
 $('devices').textContent=pads.map((p, i)=>'P'+(i+1)+'  '+(p?'Pad '+(p.index+1)+' · '+p.id:'Keyboard')).join('   /   ');
}

function setNight(on){prefs.night=on; lighting(on, track.spec.indoor); refresh(); dirty=true;}
function setMode(m){prefs.mode=(m+3)%3; refresh();}

for(const e of tracks){
 const btn=document.createElement('button');
 btn.title=e.name; btn.setAttribute('aria-label', e.name);
 btn.onclick=()=>selectEvent(e.id);
 $('dots').append(btn);
}
$('prev').onclick=()=>selectEvent(track.id-1);
$('next').onclick=()=>selectEvent(track.id+1);
[...$('modeSelect').children].forEach((b, i)=>b.onclick=()=>setMode(i));
$('night').onclick=()=>setNight(!prefs.night);
$('dark').onchange=()=>setNight($('dark').checked);
$('splitLayout').onchange=()=>{prefs.split=$('splitLayout').value; refresh(); updateSplitClass(); dirty=true;};
$('strictRule').onchange=()=>{if(beforePause==='menu'){prefs.strict=$('strictRule').value==='strict'; refresh();}};

function updateSplitClass(){
 const duel=prefs.mode===2;
 const stack=duel&&prefs.split==='auto'&&innerWidth<=730;
 $('panes').classList.toggle('stack', stack);
}

function makeLaneHUD(r){
 const div=document.createElement('section');
 div.className='lane';
 const dots='<i></i>'.repeat(track.laps);
 div.innerHTML=
  '<div class="top"><b>'+r.name+' &nbsp;/&nbsp; '+track.name+'</b>'
  +'<div class="clock">0:00.00</div>'
  +'<div class="lapInfo">Lap 1 / '+track.laps+'</div>'
  +'<div class="posInfo"></div>'
  +'<div class="progress">'+dots+'</div></div>'
  +'<div class="contactBar" hidden><span>Contact stability</span><div class="contactFillWrap"><div class="contactFill"></div></div></div>'
  +'<div class="laneBanner" hidden></div>'
  +'<div class="split" hidden></div>'
  +'<div class="signal"></div>'
  +'<div class="rhythmBox">'
   +'<div class="feet"><span class="footTag left">ZL</span><span class="cadenceFeedback">Rhythm</span><span class="footTag right">ZR</span></div>'
   +'<div class="cadenceTrack"><div class="sweetSpot"></div><div class="needle"></div></div>'
   +'<div class="stamTrack"><div class="stamFill"></div></div>'
  +'</div>'
  +'<div class="speed"><strong>0</strong><small> km/h</small><div></div></div>'
  +'<div class="hint"></div>';
 $('panes').append(div);
 r.el=div;
}

function clearInput(){keys.clear(); pressed.clear(); padTap=[[], []];}

function start(){
 if(dialog.open)dialog.close();
 clearInput();
 document.activeElement?.blur();
 $('lobby').hidden=true;
 $('competition').hidden=false;
 $('panes').replaceChildren();

 const mode=prefs.mode;
 humanCount=mode===2 ? 2 : 1;
 const isLong=track.type===1;
 skaters=[];

 if(mode===0){
  // 1P Practice (empty rink)
  skaters.push(makeSkater(track, 0, {total:1, lane:0, name:'P1'}));
 }else if(mode===1){
  // 1P vs Adaptive Robots: 1 paired bot on Long Track, 3 bots on Short Track
  const total=isLong ? 2 : 4;
  skaters.push(makeSkater(track, 0, {total, lane:0, name:'P1'}));
  const skills=[0.65, 0.35, 0.90];
  for(let b=1;b<total;b++){
   skaters.push(makeSkater(track, b, {
    total, bot:true, lane:isLong?1:0,
    botSkill:skills[(b-1)%skills.length],
    botStyle:b-1,
    name:'Bot '+b
   }));
  }
 }else{
  // 2P 1v1 Split-Screen
  skaters.push(makeSkater(track, 0, {total:2, lane:0, name:'P1'}));
  skaters.push(makeSkater(track, 1, {total:2, lane:1, name:'P2'}));
 }

 configureSkates(track);
 for(let i=0;i<humanCount;i++)makeLaneHUD(skaters[i]);
 updateSplitClass();

 state='countdown'; timer=3; simTime=doneTime=0; dirty=true;
 tone(390, 0.14);
 hud();
}

function home(){
 if(dialog.open)dialog.close();
 clearInput();
 $('lobby').hidden=false;
 $('competition').hidden=true;
 state='menu';
 selectEvent(track.id);
}

function pause(){
 if(dialog.open||state==='finish')return;
 clearInput();
 beforePause=state; state='paused';
 $('results').hidden=true; $('config').hidden=false;
 $('dialogTitle').textContent=beforePause==='menu' ? 'Settings' : 'Paused';
 $('resume').textContent=beforePause==='menu' ? 'Done' : 'Resume';
 $('again').hidden=$('home').hidden=(beforePause==='menu');
 $('strictRule').disabled=beforePause!=='menu';
 refresh();
 dialog.showModal();
 $('resume').focus();
}

function resume(){
 if(state==='results'){start(); return;}
 dialog.close();
 state=beforePause;
 clearInput();
 dirty=true;
 document.activeElement?.blur();
}

$('launch').onclick=start;
$('pause').onclick=$('settings').onclick=pause;
$('resume').onclick=resume;
$('again').onclick=start;
$('home').onclick=home;
$('close').onclick=()=>state==='results' ? home() : resume();
dialog.oncancel=e=>{e.preventDefault(); $('close').click();};

function rankedOrder(){
 return skaters.slice().sort((a, b)=>{
  if(a.dq!==b.dq)return a.dq ? 1 : -1;
  if(a.finish!==null&&b.finish!==null)return a.finish-b.finish;
  if(a.finish!==null)return -1;
  if(b.finish!==null)return 1;
  return b.progress-a.progress;
 });
}

function showResults(){
 state='results';
 $('countdown').textContent='';
 clearInput();
 const order=rankedOrder();
 const humans=skaters.slice(0, humanCount);
 let title='Finish';
 if(humanCount===2){
  const [a, b]=humans;
  if(a.dq&&b.dq)title='Both Disqualified';
  else if(a.dq)title='Player 2 wins (P1 DQ)';
  else if(b.dq)title='Player 1 wins (P2 DQ)';
  else if(Math.round(a.finish*100)===Math.round(b.finish*100))title='Photo finish · Tie';
  else title=a.finish<b.finish ? 'Player 1 wins' : 'Player 2 wins';
 }else{
  const h=humans[0];
  if(h.dq)title='Disqualified';
  else if(prefs.mode===1){
   const place=order.indexOf(h)+1;
   title=place===1 ? '1st Place · Winner!' : place===2 ? '2nd Place' : place===3 ? '3rd Place' : place+'th Place';
  }
 }

 let html='<p>'+track.name+' · '+track.spec.name+(prefs.strict?' · Strict rules':'')+'</p>';
 html+='<table><tr><th>Pos</th><th>Skater</th><th>Time</th><th>Peak</th><th>Status</th></tr>';
 order.forEach((r, idx)=>{
  const status=r.dq ? '<span class="bad">'+(r.dqReason||'DQ')+'</span>'
   : r.lanePenalty ? '+'+(r.lanePenalty*2)+' s lane'
   : 'Clean';
  html+='<tr><td>#'+(idx+1)+'</td><td><strong>'+r.name+'</strong></td><td>'+(r.dq?'DQ':timeString(r.finish))+'</td><td>'+Math.round(r.peak*3.6)+' km/h</td><td>'+status+'</td></tr>';
 });
 html+='</table>';

 // Save Personal & Session Bests for human skaters
 for(const r of humans){
  if(r.finish!=null&&!r.dq){
   const id=keyFor(r), entry={time:r.finish, splits:r.lapSplits.slice()};
   let tag='';
   if(!allBests[id]||r.finish<allBests[id].time){
    allBests[id]=entry; storageOK=write('records', allBests);
    tag=' · <b class="good">New Personal Best!</b>';
   }
   if(!sessionBests[id]||r.finish<sessionBests[id].time){
    sessionBests[id]=entry; write('session', sessionBests, true);
    if(!tag)tag=' · Session Best';
   }
   html+='<p>'+r.name+' · '+timeString(r.finish)+tag+'</p>';
  }else if(r.dq){
   html+='<p class="bad">'+r.name+' · Disqualified ('+r.dqReason+')</p>';
  }
 }
 if(!storageOK)html+='<p>Browser storage unavailable. Records last until reload.</p>';

 $('results').innerHTML=html;
 $('results').hidden=false;
 $('config').hidden=true;
 $('dialogTitle').textContent=title;
 $('resume').textContent='Skate again';
 $('again').hidden=true;
 $('home').hidden=false;
 dialog.showModal();
 $('resume').focus();
}

// Keyboard layouts: [left, right, pushLeft, pushRight, cross, tuck, brake]
const layouts=[
 ['KeyA', 'KeyD', 'KeyZ', 'KeyX', 'ShiftLeft', 'KeyQ', 'KeyR'],
 ['ArrowLeft', 'ArrowRight', 'KeyI', 'KeyO', 'ShiftRight', 'KeyP', 'ArrowDown']
];

function axis(p, i){
 const v=p?.axes[i]||0;
 return Math.sign(v)*clamp((abs(v)-0.13)/0.87);
}

function readHumanInput(i){
 const p=pads[i];
 const held=k=>p?.buttons[k]?.pressed||p?.buttons[k]?.value>0.42||false;
 const tap=k=>!!padTap[i][k];
 const [left, right, pushL, pushR, crossK, tuckK, brakeK]=layouts[i];
 return {
  steer:keys.has(left)-keys.has(right)-axis(p, 0),
  pushLeft:pressed.has(pushL)||tap(6),   // ZL
  pushRight:pressed.has(pushR)||tap(7),  // ZR
  cross:keys.has(crossK)||held(0),       // B
  tuck:keys.has(tuckK)||held(4),         // L
  brake:keys.has(brakeK)||held(5),       // R
  look:-axis(p, 2),
  tilt:-axis(p, 3)
 };
}

const restartHolds=[0, 1].map(()=>SnowRemote.reader(()=>9));

function poll(ms=performance.now()){
 const current=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false);
 let changed=false;
 for(let i=0;i<2;i++){
  const live=current.find(p=>p.index===padSlots[i]);
  if(pads[i]&&!live){
   if((state==='run'||state==='countdown')&&i<humanCount)pause();
   padSlots[i]=null; padLast[i]=[]; padTap[i]=[]; changed=true;
  }
  pads[i]=live||null;
 }
 for(const p of current){
  if(padSlots.includes(p.index))continue;
  const i=padSlots.indexOf(null); if(i<0)break;
  padSlots[i]=p.index; pads[i]=p; changed=true;
 }
 for(let i=0;i<2;i++){
  const p=pads[i];
  const canRestart=i<humanCount&&['run', 'countdown', 'results'].includes(state);
  const retry=restartHolds[i](p, ms, canRestart);
  if(!p)continue;
  const now=p.buttons.map(b=>b.pressed||b.value>0.42);
  now[17]=axis(p, 0)<-0.62; now[18]=axis(p, 0)>0.62;
  const tap=k=>now[k]&&!padLast[i][k];
  for(let k=0;k<now.length;k++)if(tap(k))padTap[i][k]=true;
  if(now.some(Boolean)&&!padMode){padMode=true; changed=true;}

  if(state==='menu'){
   if(tap(14)||tap(17))selectEvent(track.id-1);
   else if(tap(15)||tap(18))selectEvent(track.id+1);
   else if(tap(0)||tap(12))setMode(prefs.mode+1);
   else if(tap(4))setNight(!prefs.night);
   else if(tap(8))pause();
   else if(tap(1))start();
  }else if(dialog.open){
   const controls=[...dialog.querySelectorAll('select,input,.actions button')].filter(b=>b.offsetWidth&&!b.disabled);
   const active=document.activeElement, atIdx=controls.indexOf(active);
   if(retry.fire)start();
   else if(tap(0)||tap(8))$('close').click();
   else if(tap(12)||tap(13)||tap(14)||tap(15)){
    controls[(atIdx+(tap(12)||tap(14)?-1:1)+controls.length)%controls.length].focus();
   }else if(tap(1)){
    if(active?.tagName==='SELECT'){active.selectedIndex=(active.selectedIndex+1)%active.options.length; active.onchange();}
    else active?.click();
   }
  }else if(i<humanCount&&(state==='run'||state==='countdown')){
   if(tap(8))pause();
   else if(retry.fire)start();
  }
  padLast[i]=now;
 }
 if(changed)refresh();
}

window.addEventListener('keydown', e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||dialog.open)return;
 const k=e.code;
 if(padMode){padMode=false; refresh();}
 if(e.repeat){if(k.startsWith('Arrow')||k==='Space')e.preventDefault(); return;}
 if(state==='menu'){
  if((k==='Space'||k==='Enter')&&document.activeElement.tagName==='BUTTON')return;
  if(k==='Enter'||k==='Space')start();
  else if(k==='ArrowRight')selectEvent(track.id+1);
  else if(k==='ArrowLeft')selectEvent(track.id-1);
  else if(k==='KeyM')setMode(prefs.mode+1);
  else if(k==='KeyN')setNight(!prefs.night);
  else if(k==='Escape')pause();
  else return;
 }else if(state==='run'||state==='countdown'){
  if(k==='Escape')pause();
  else if(k==='KeyT')start();
  else{keys.add(k); pressed.add(k);}
 }else return;
 unlock();
 e.preventDefault();
});
window.addEventListener('keyup', e=>keys.delete(e.code));
window.addEventListener('blur', ()=>{clearInput(); if(state==='run'||state==='countdown')pause();});

function announceLap(r){
 const k=r.lapSplits.length-1;
 const lines=[];
 if(humanCount===2){
  const other=skaters[1-r.index];
  if(other.lapSplits[k]==null)lines.push('<div>First across</div>');
  else lines.push('<div>vs '+other.name+deltaHtml(r.lapSplits[k]-other.lapSplits[k])+'</div>');
 }else{
  const prev=allBests[keyFor(r)];
  if(prev?.splits?.[k]!=null)lines.push('<div>vs PB '+deltaHtml(r.lapSplits[k]-prev.splits[k])+'</div>');
  else lines.push('<div>Lap '+(k+1)+' · '+timeString(r.lapSplits[k])+'</div>');
 }
 r.notice={until:simTime+3.2, html:'<small>Lap '+(k+1)+' / '+track.laps+'</small>'+lines.join('')};
}

function tick(dt){
 if(state==='countdown'){
  const last=timer; timer-=dt;
  if(timer<1e-8){
   state='run';
   for(const r of skaters){
    r.started=true;
    r.speed=4.2;
    r.strideClock=track.spec.strideBase*0.85;
   }
   tone(640, 0.28, 1080, 'triangle', 0.075);
  }else if(Math.ceil(timer)!==Math.ceil(last)){
   tone(390, 0.14);
  }
 }else if(state==='run'){
  simTime+=dt;
  const humanRef=skaters[0];
  const inputs=skaters.map((r, i)=>r.bot ? robotInput(r, track, skaters, humanRef) : readHumanInput(i));
  const prevSplits=skaters.map(r=>r.lapSplits.length);

  advanceAll(skaters, track, inputs, dt, prefs.strict);

  // Trigger sound events & lap split banners for human skaters
  for(let i=0;i<humanCount;i++){
   const r=skaters[i];
   for(const ev of r.soundEvents)playSound(ev);
   if(r.lapSplits.length>prevSplits[i]&&r.finish===null)announceLap(r);
  }

  // End heat when all human skaters have either finished or been DQd
  const humans=skaters.slice(0, humanCount);
  if(humans.every(r=>r.finish!==null||r.dq)){
   state='finish';
   doneTime=humans.some(r=>r.dq) ? 1.4 : 1.7;
  }
 }else if(state==='finish'){
  doneTime-=dt; simTime+=dt;
  const inputs=skaters.map(r=>r.bot ? robotInput(r, track, skaters, skaters[0]) : zeroInput);
  advanceAll(skaters, track, inputs, dt, prefs.strict);
  if(doneTime<=0)showResults();
 }
 pressed.clear();
 padTap=[[], []];
}

function setText(el, v){if(el.textContent!==v)el.textContent=v;}

function hud(){
 setText($('countdown'), state==='countdown' ? String(Math.ceil(timer)) : state==='run'&&simTime<0.6 ? 'GO!' : '');
 const order=rankedOrder();

 for(let i=0;i<humanCount;i++){
  const r=skaters[i], el=r.el;
  if(!el)continue;
  const q=s=>el.querySelector(s);
  const ctrl=!!pads[i];
  const finished=r.finish!==null;

  setText(q('.clock'), timeString(elapsed(r)));
  const dispLap=Math.min(track.laps, r.lap+1);
  setText(q('.lapInfo'), finished ? 'Finished' : 'Lap '+dispLap+' / '+track.laps+(r.lanePenalty?' · +'+(r.lanePenalty*2)+' s':''));
  if(skaters.length>1){
   const place=order.indexOf(r)+1;
   setText(q('.posInfo'), 'Position '+place+' / '+skaters.length+(track.type===1 ? (r.targetLane===0?' · Inner lane':' · Outer lane') : ''));
  }else{
   setText(q('.posInfo'), track.type===1 ? (r.targetLane===0?'Inner lane (White)':'Outer lane (Red)') : 'Solo Practice');
  }
  q('.progress').querySelectorAll('i').forEach((dot, idx)=>dot.classList.toggle('past', idx<r.lap));

  // Short Track Contact Stability gauge
  const cBar=q('.contactBar');
  const showContact=track.type===0&&!finished&&!r.dq&&(r.contactHeat>0.05||r.contactFlash>0);
  cBar.hidden=!showContact;
  if(showContact){
   q('.contactFill').style.width=Math.round(clamp(r.contactHeat)*100)+'%';
  }

  // Long Track Lane Crossing banner
  const lb=q('.laneBanner');
  const showLane=track.type===1&&!finished&&!r.dq&&r.laneCue&&r.laneCue!=='Lane OK';
  lb.hidden=!showLane;
  if(showLane)setText(lb, r.laneCue);

  // Lap Split popup
  const popup=q('.split');
  popup.hidden=!r.notice||r.notice.until<simTime||finished;
  if(!popup.hidden&&r.notice!==r.lastNotice){popup.innerHTML=r.notice.html; r.lastNotice=r.notice;}

  // Signal / DQ / Wipeout alert
  const sig=r.dq ? 'DISQUALIFIED · '+r.dqReason
   : r.fall>0 ? 'WIPEOUT!'
   : finished ? 'FINISH!'
   : r.laneWarn>1.5 ? 'WRONG LANE! +2 s'
   : r.cutCooldown>1.4 ? 'CORNER CUT WARNING!'
   : '';
  setText(q('.signal'), sig);

  // Rhythm & Stamina widget
  const leftTag=q('.footTag.left'), rightTag=q('.footTag.right');
  setText(leftTag, ctrl ? 'ZL' : (i===0?'Z':'I'));
  setText(rightTag, ctrl ? 'ZR' : (i===0?'X':'O'));
  leftTag.classList.toggle('next', r.strideSide<0);
  rightTag.classList.toggle('next', r.strideSide>0);

  const period=idealPeriod(r, track);
  const ratio=clamp(r.strideClock/(period*1.25), 0, 1);
  q('.needle').style.left=Math.round(ratio*100)+'%';
  setText(q('.cadenceFeedback'), r.cadenceUntil>r.clock ? r.cadenceLabel : (r.cross>0.4?'Crossover!':'Alternate'));
  q('.stamFill').style.width=Math.round(r.stamina*100)+'%';

  // Speedometer
  setText(q('.speed strong'), String(Math.round(r.speed*3.6)));
  const stateLabel=finished ? 'Finished'
   : r.dq ? 'DQ'
   : r.fall>0 ? 'Sliding'
   : r.brake>0.35 ? 'Brake'
   : r.cross>0.4 ? 'Crossover'
   : r.tuck>0.45 ? 'Aero Tuck'
   : (track.type===1&&(r.clapLeft>0.35||r.clapRight>0.35)) ? 'Clap Snap'
   : track.spec.name;
  setText(q('.speed div'), stateLabel);

  // Controls hint during first 7 seconds
  const hint=q('.hint');
  hint.hidden=finished||r.dq||simTime>7.5;
  if(!hint.hidden){
   setText(hint, ctrl
    ? 'ZL / ZR  Alternate push   ·   B + Stick  Crossover turn   ·   L  Tuck   ·   R  Brake'
    : i===0 ? 'Z / X  Alternate push   ·   A / D  Steer   ·   L-Shift  Crossover   ·   Q  Tuck'
            : 'I / O  Alternate push   ·   ← / →  Steer   ·   R-Shift  Crossover   ·   P  Tuck');
  }
 }
}

function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio, 1.4, 1900/innerWidth));
 renderer.setSize(innerWidth, innerHeight, false);
 updateSplitClass();
 dirty=true;
}
window.addEventListener('resize', resize);

function paint(){
 const menu=state==='menu'||(state==='paused'&&beforePause==='menu');
 const duel=!menu&&humanCount===2;
 const stack=duel&&prefs.split==='auto'&&innerWidth<=730;
 const w=innerWidth/(duel&&!stack ? 2 : 1);
 const h=innerHeight/(duel&&stack ? 2 : 1);

 // Pose all active skaters
 for(let i=0;i<skaters3D.length;i++){
  const r=skaters[i];
  const rig=skaters3D[i];
  rig.root.visible=!!r;
  rig.trace.visible=!!r&&!menu;
  if(r){
   poseSkater(r, track, menu ? performance.now()*0.001 : simTime);
   if(!menu)skateTracksBehind(r);
  }
 }

 renderer.setScissorTest(true);
 const viewCount=menu ? 1 : humanCount;
 for(let i=0;i<viewCount;i++){
  const r=skaters[i];
  const vx=stack ? 0 : i*w;
  const vy=stack&&duel ? (1-i)*h : 0;
  renderer.setViewport(vx, vy, w, h);
  renderer.setScissor(vx, vy, w, h);
  renderer.clear();
  viewSkater(track, r, menu, w, h);
  renderer.render(scene, camera);
 }
 renderer.setScissorTest(false);
 dirty=false;
}

let last=performance.now(), debt=0;
function frame(now){
 const dt=clamp((now-last)/1000, 0, 0.2);
 last=now;
 poll(now);
 if(['run', 'countdown', 'finish'].includes(state)){
  debt+=dt;
  while(debt>=1/120){tick(1/120); debt-=1/120;}
  hud();
  dirty=true;
 }else if(state==='menu'){
  // Gentle idle clap-skate demo pulse in lobby on Long Track
  if(track.type===1&&skaters[0]){
   const t=now*0.001;
   skaters[0].stridePhase=(t*0.75)%1;
   const open=smooth((skaters[0].stridePhase-0.35)/0.25)*(1-smooth((skaters[0].stridePhase-0.82)/0.12));
   skaters[0].clapLeft=open;
   skaters[0].clapRight=0;
   dirty=true;
  }
 }
 if(dirty)paint();
 requestAnimationFrame(frame);
}

resize();
selectEvent(track.id);
paint();
requestAnimationFrame(frame);
