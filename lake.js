'use strict';
const descriptions=[
 'Practice six jumps and three spins on the frozen lake.',
 'Skate together and choose your own jumps and spins.',
 'Skate, aim and shoot at the red net. Chase your rebounds.',
 'Share the puck, pass to your partner and score together.',
 'Race for the puck. P1 shoots right, P2 shoots left. First to five wins.',
 'P1 shoots, P2 guards the net. Five attempts, 15 seconds each.'
];
const keysets=[
 ['KeyA','KeyD','KeyW','KeyS','Space','ShiftLeft','KeyQ','KeyE','KeyR','KeyF','KeyG','Digit1','Digit3'],
 ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','ShiftRight','Comma','Period','Slash','Semicolon','KeyO','Digit8','Digit0']
];
let lake=Lake.game(),preview=true,prev=0,bank=0,now=0,retry=0;
const keys=new Set(),pressed=new Set(),help=$('help');
const slots=[0,1].map(()=>({pad:null,last:[],read:SnowRemote.reader(),pending:new Set()}));
let audio;
function ping(f=660){
 try{
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const t=audio.currentTime,osc=audio.createOscillator(),vol=audio.createGain();
  osc.type='triangle';osc.frequency.value=f;vol.gain.value=.115;
  vol.gain.exponentialRampToValueAtTime(.0001,t+.24);
  osc.connect(vol).connect(audio.destination);osc.start();osc.stop(t+.25);
 }catch{}
}
function reset(mode,front=true){
 lake=Lake.game((mode+6)%6);preview=front;bank=0;
 if(front){
  lake.p.forEach((p,i)=>{p.face=lake.figure?(i?-.83:1.11):p.face;if(lake.mode===1)p.x=i?1.62:-1.62});
 }
 $('lobby').hidden=!front;$('hud').hidden=front;
 $('count').textContent='Pine Run  /  '+(lake.mode+1)+' of 6';
 $('mode').textContent=Lake.modes[lake.mode];
 $('desc').textContent=descriptions[lake.mode];
 pressed.clear();keys.clear();retry=0;
 slots.forEach(s=>s.pending.clear());
}
function choose(d){reset(lake.mode+d)}
function pause(open){
 keys.clear();pressed.clear();retry=0;
 slots.forEach(s=>s.pending.clear());
 if(!open){help.close();return}
 if(!help.open){help.showModal();$('resume').focus()}
}
$('menu').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);
$('back').onclick=()=>{pause(false);reset(lake.mode)};
$('prev').onclick=()=>choose(-1);$('next').onclick=()=>choose(1);
$('play').onclick=()=>{ping();reset(lake.mode,false)};
help.oncancel=e=>{e.preventDefault();pause(false)};
addEventListener('blur',()=>{keys.clear();pressed.clear();if(!preview&&!lake.over)pause(true)});
addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||help.open)return;
 if(e.code==='Escape'){e.preventDefault();pause(true);return}
 if(e.code==='Tab'&&!preview){e.preventDefault();reset(lake.mode);return}
 if(e.code==='Enter'&&document.activeElement?.matches('a,button:focus-visible'))return;
 if(['Enter','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Slash'].includes(e.code))e.preventDefault();
 if(e.code==='KeyT')retry=performance.now();
 keys.add(e.code);pressed.add(e.code);
});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyT')retry=0});
function controls(t){
 const pads=SnowRemote.connected();
 if(lake.p.length===1&&!pads.some(p=>p.index===slots[0].pad?.index))slots[1].pad=null;
 const spare=pads.filter(p=>!slots.some(s=>s.pad?.index===p.index));
 let restart=false;
 slots.forEach((slot,i)=>{
  const old=slot.pad;
  slot.pad=pads.find(p=>p.index===old?.index)||spare.shift()||null;
  const buttons=slot.pad?.buttons.map(SnowRemote.down)||[];
  if(old?.index!==slot.pad?.index){
   if(old&&lake.p[i]&&!preview)pause(true);
   slot.last=buttons;slot.pending.clear();
  }
  const r=slot.read(slot.pad,t,!help.open&&!!lake.p[i]);
  if(r.fire)restart=true;
  buttons.forEach((on,j)=>{if(on&&!slot.last[j]&&j!==r.button)slot.pending.add(j)});
  slot.last=buttons;slot.held=j=>r.button!==j&&buttons[j];
 });
 const tap=j=>slots.some((s,i)=>(lake.p[i]||preview)&&s.pending.has(j));
 const take=k=>pressed.has(k);
 if(help.open){
  $('inputs').textContent=slots.map((s,i)=>'P'+(i+1)+' · '+(s.pad?'Controller '+s.pad.index:'Keyboard')).join('     /     ');
  if(tap(8)||tap(0)||tap(1))pause(false);
  return null;
 }
 if(tap(8)){pause(true);return null}
 if(restart||retry&&t-retry>600){reset(lake.mode,false);return null}
 if(preview){
  if(tap(14)||tap(12)||take('ArrowLeft')||take('KeyA'))choose(-1);
  else if(tap(15)||tap(13)||take('ArrowRight')||take('KeyD'))choose(1);
  else if(tap(1)||take('Enter')||take('Space')){reset(lake.mode,false);ping()}
  return null;
 }
 if(tap(3)){reset(lake.mode);return null}
 return lake.p.map((p,i)=>{
  const s=slots[i],ks=keysets[i],edge=n=>take(ks[n]),down=n=>keys.has(ks[n]);
  const raw=n=>s.pad?.axes[n]||0;
  const axis=n=>{const v=s.pad?.axes[n]||0;return Math.sign(v)*clamp((abs(v)-.15)/.85,0,1)};
  const tap=n=>s.pending.has(n);
  const side=Number(down(12))-Number(down(11));
  const vertical=i?Number(keys.has('Digit9'))-Number(keys.has('Digit7')):Number(keys.has('Digit2'))-Number(keys.has('Digit4'));
  const keeper=lake.goalie&&i===1;
  const netAim=p.target?.type==='net'||keeper||lake.figure;
  const spin=down(9)||s.held(6),trigger=down(10)||s.held(7);
  // Keep raw angle through the cardinal points. Use a circular dead zone.
  const rx=raw(2),rz=raw(3),mag=Math.hypot(rx,rz);
  const scale=mag>.14?clamp((mag-.14)/.8,0,1)/mag:0;
  const keyboardAim=side||vertical;
  return {x:Number(down(1))-Number(down(0))||axis(0),z:Number(down(3))-Number(down(2))||axis(1),
   ax:keyboardAim?(netAim?side:0):rx*scale,
   az:keyboardAim?(netAim?vertical:0):rz*scale,corner:side,
   goalLock:!keeper&&(tap(11)||take(i?'KeyM':'KeyC')),
   lock:edge(9)||tap(6),reload:tap(2)||take('KeyY'),crouch:s.held(11)||down(5),
   action:edge(4)||tap(1),brake:down(5)||s.held(lake.figure?4:0),
   reverse:tap(0)||take(i?'KeyN':'KeyB'),
   next:edge(6)||tap(14)?-1:edge(7)||tap(15)||tap(7)?1:0,type:edge(8)||tap(12)?1:tap(13)?-1:0,
   spin,pull:trigger,pass:tap(5)||take(i?'KeyP':'KeyH'),slap:trigger};
 });
}
function write(id,value){if($(id).textContent!==value)$(id).textContent=value}
function updateHud(){
 const g=lake,pad=slots[0].pad;
 const owner=g.p[g.puck.owner],lock=owner?.target;
 $('announce').hidden=preview||!(g.waiting||g.collect);
 write('announce',g.waiting?g.event+'   ·   Y  '+(g.over?'New match':'Drop puck'):'Skate over the puck');
 $('netAim').hidden=preview||lock?.type!=='net';
 if(lock?.type==='net'){
  $('spot').style.left=50+lock.h*43+'%';$('spot').style.top=50+lock.v*39+'%';
 }
 $('score').hidden=preview||g.figure;
 if(preview){
  write('startKey',pad?'A':'Space');
  write('hint',pad?'D-pad  Choose mode    •    Minus  Controls':'← →  Choose mode    •    Esc  Controls');
  return;
 }
 const [a,b]=g.score;
 write('score',g.goalie?'Shot '+g.attempt+'/5  ·  '+a+' goals   '+b+' saves  ·  '+Math.ceil(max(0,g.clock))+' s':g.duel?'P1   '+a+'   /   '+b+'   P2':'Goals   '+a);
 $('p2').hidden=!g.p[1];
 g.p.forEach((p,i)=>{
  const id='p'+(i+1),j=Lake.jumps[p.jump];
  const top='P'+(i+1)+'   ·   '+(slots[i].pad?'Pad':i?'Arrows':'WASD');
  const name=g.figure?(p.move==='spin'?Lake.spins[p.spin]+' spin':j.name):g.goalie&&i?p.save||'Goalie':
   p.held?'Slap shot '+Math.round(100*min(1,p.held/.72))+'%':p.target?({net:'Net locked',partner:'Partner locked',ice:'Spot locked'})[p.target.type]:g.puck.owner===i?'On puck':g.duel?'Skater':g.team?'Partner':'Skater';
  const stance=p.backwards?'Backward':'Forward';
  const hint=g.figure?(p.move==='landing'?'Landing':p.move==='jump'?j.entry:
   p.move==='spin'?Math.round(p.rate*30/Math.PI)+' rpm   ·   '+(p.pull>.65?'Leg tucked':'Leg extended'):
   stance+'   ·   '+Lake.spins[p.spin]+' spin   ·   '+p.done+' landed'):
   g.goalie&&i?(slots[i].pad?'Right stick  Save   ·   R3  Crouch':'8 / 0  Side   ·   7 / 9  High / low   ·   Shift  Crouch'):
   p.target?(slots[i].pad?'ZL':i?';':'F')+'  Unlock   ·   '+(p.target.type==='net'?'Pick a corner':p.target.type==='partner'?'Pass to teammate':'Fixed point'):
   g.duel?(i?'Attack left':'Attack right'):g.team?(slots[i].pad?'R  Pass':i?'P  Pass':'H  Pass'):'Aim at the red net';
  const o=$(id),html='<small>'+top+'</small><strong>'+name+'</strong>'+hint;
  if(o.innerHTML!==html)o.innerHTML=html;
 });
 const spinning=g.p.find(p=>p.move==='spin');
 const spinTips=spinning&&(slots[spinning.i].pad?'Left stick ↑  Arms   •   Right stick ↓  Crouch   •   Hold ZR  Pull leg in':
  spinning.i?'↑  Raise arms   •   9  Crouch   •   Hold O  Pull leg in':'W  Raise arms   •   2  Crouch   •   Hold G  Pull leg in');
 write('tips',g.figure?spinTips||(pad?'ZR  Next jump   •   A  Jump   •   B  Reverse stance   •   ↑ ↓  Spin type   •   Hold ZL  Spin':
  'Q / E  Jump type   •   Space  Jump   •   B  Reverse stance   •   R  Spin type   •   Hold F  Spin'):
  g.waiting?'Skate freely   •   Y  '+(g.over?'New match':'Reload puck'):
  pad?'Right stick  Aim   •   R3  Goal   •   ZL  Lock   •   A  Wrist / steal   •   Hold ZR  Slap shot':
  'C  Goal   •   F  Lock   •   1 / 3  Aim   •   4 / 2  High / low   •   Space  Wrist / steal   •   Hold G  Slap shot');
}
function frame(t){
 const delta=clamp((t-prev)/1000,0,.12);prev=t;bank+=delta;
 if(bank>=Lake.dt){
  const inputs=controls(t);
  slots.forEach(s=>s.pending.clear());pressed.clear();
  while(bank>=Lake.dt){
   bank-=Lake.dt;
   if(help.open)continue;
   now+=Lake.dt;
   if(preview&&lake.figure){
    lake.p.forEach((p,i)=>{
     p.face=(i?-.54:1.11)+.25*sin(now*.86+i);
     p.lean=.14*sin(now*1.3+i);
     p.stride=now*2;p.speed=1.3;
    });
   }
   if(inputs){
    Lake.step(lake,inputs);
    for(const u of inputs){u.next=u.type=0;u.reverse=u.goalLock=u.action=u.pass=u.lock=u.reload=false}
    if(lake.last){ping(({goal:920,slap:142,wrist:270,pass:390,save:190})[lake.last]||340);lake.last=''}
   }
  }
 }
 if(!help.open){updateHud();paintLake(lake,now,preview,delta)}
 requestAnimationFrame(frame);
}
reset(0);requestAnimationFrame(frame);
