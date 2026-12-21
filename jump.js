'use strict';
const defaults={push:1,menu:0,restart:9,pause:8,jump:6,tuck:7,replay:4};
const labels={push:'A · Push',menu:'B · Menu / jump',restart:'Restart',pause:'Pause',jump:'ZL · Land',tuck:'ZR · Tuck',replay:'L · Replay'};
function read(key){try{return JSON.parse(localStorage.getItem('sj1.'+key))||{}}catch{return {}}}
function save(key,obj){try{localStorage.setItem('sj1.'+key,JSON.stringify(obj))}catch{}}
const prefs={level:0,wind:1,profile:0,dead:12,strength:55,...read('prefs')};
const saved=read('pad'),map={...defaults},records=read('telemarkRecords');
for(const k in map)map[k]=saved[k]??saved[{menu:'land',replay:'left'}[k]]??defaults[k];
// Upgrade old defaults while keeping deliberate remaps and unrelated assignments.
if(map.pause===9){
 const occupied=Object.keys(map).find(k=>map[k]===8);
 if(occupied)map[occupied]=map.restart===3?3:9;
 map.pause=8;
 if(map.restart===3||occupied==='restart')map.restart=9;
}
if(map.restart===3&&!Object.values(map).includes(9))map.restart=9;
const retryHold=SnowRemote.reader(()=>map.restart);
const keys=new Set(),actions=new Set();
let state='menu',match=false,turn=0,rounds=[],scores=[],r=jumper(0,0,0),frames=[],replayT=0;
let heard=-1,listenAt=0;
let pad=null,last=[],capture=null,cursor=-1,dirty=true,rumble=0,prev=null,lag=0;
// Track both pads every frame so a held A never starts the next player's jump.
let histories=new Map();
function playerIndex(){
 if(!match||state==='menu')return 0;
 return (state==='end'?scores.length:turn)%2;
}
const writeText=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
const profileName=n=>'P'+String(n).padStart(2,'0'),randomProfile=()=>1+Math.floor(Math.random()*6);
const settings=()=>[['level','Difficulty',levels],['wind','Conditions',winds],...(!match&&prefs.wind?[['profile','Wind profile',['Random',...Array.from({length:6},(_,i)=>profileName(i+1))]]]:[])];
function front(){
 $('free').classList.toggle('on',!match);$('comp').classList.toggle('on',match);
 const choices=settings();
 cursor=Math.min(cursor,choices.length);
 $('choices').innerHTML=choices.map(([k,label,values],j)=>'<div class="opt '+(cursor===j+1?'focus':'')+'"><span>'+label+'</span><button aria-label="Previous '+label+'">‹</button><b>'+values[prefs[k]]+'</b><button aria-label="Next '+label+'">›</button></div>').join('');
 Array.from($('choices').children).forEach((node,j)=>{node.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>adjust(j+1,i*2-1))});
 $('desc').textContent=(match?'Three jumps each, matched wind. ':'Hold ZR to tuck. Jump with '+(skiProfile.classic?'ZL':'B')+' in green. ')+
  (prefs.level?'Tap ZL in flight to land.':'Beginner lands automatically.');
 $('go').innerHTML='<kbd>B</kbd> Back to the beam';
 const best=records[prefs.level];
 $('personal').textContent=match?'Three rounds   ·   Highest total wins':best?'Personal best   ·   '+best.dist+' m   /   '+best.pts+' pts':'B to return   ·   Esc for controls';
 $('free').style.outline=$('comp').style.outline='';
 if(cursor===0)$(match?'comp':'free').style.outline='3px solid #27d7cb';
 dirty=true;
}
function adjust(row,dir){
 cursor=row;
 if(row===0)match=!match;
 else{
  const [key,,opts]=settings()[row-1];
  prefs[key]=(prefs[key]+opts.length+dir)%opts.length;save('prefs',prefs);
 }
 front();
}
$('free').onclick=()=>{match=false;front()};$('comp').onclick=()=>{match=true;front()};
function screen(mode){
 state=mode;lag=0;dirty=true;actions.clear();
 $('hud').hidden=mode!=='play';$('end').hidden=mode!=='end';$('front').hidden=mode!=='menu';
 $('tools').hidden=mode==='replay';$('exitReplay').hidden=mode!=='replay';
 $('setup').textContent=mode==='play'?'Ⅱ   Pause':'Controls & settings';
 $('pad').hidden=mode==='play'||mode==='end';
 $('beamPrompt').hidden=mode!=='beam';
 $('event').hidden=mode!=='beam'||match&&scores.length>0;
}
function dress(i){
 suit.color.set(i?0x0062ed:0xe63521);
 const t=bib.material.map,ctx=t.image.getContext('2d');
 ctx.fillStyle='#f5fbff';ctx.fillRect(0,0,222,160);ctx.fillStyle='#122b4d';ctx.fillText(i?'02':'01',111,88);t.needsUpdate=true;
}
function home(){
 stopBuzz();r=jumper(prefs.level,prefs.wind,0);dress(0);cursor=-1;
 screen('menu');front();
}
function toBeam(retry=false){
 if(state==='menu'||(match&&scores.length===6)){
  turn=0;scores=[];rounds=[];
  const pool=[1,2,3,4,5,6];
  for(let i=0;i<3;i++)rounds.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
 }else if(match)turn=scores.length;
 const p=match?rounds[Math.floor(turn/2)]:retry?r.profile:prefs.profile||randomProfile();
 r=jumper(prefs.level,prefs.wind,prefs.wind?p:0);dress(turn%2);
 stopBuzz();frames=[];rumble=0;screen('beam');
 $('beamStatus').textContent=(match?'P'+(turn%2+1)+' · Round '+(1+Math.floor(turn/2))+' / 3':'K120')+'   ·   '+levels[r.level]+'   ·   '+winds[r.wind];
}
function push(){
 if(state==='beam'){
  screen('play');r.phase='inrun';r.v=2.1;
 }else if(state==='end')toBeam();
 else if(state==='replay')screen('end');
}
function eventMenu(){
 if(state==='menu')toBeam();
 else if(state==='end'||state==='beam'&&(!match||!scores.length))home();
 else if(state==='beam')pause();
}
$('event').onclick=$('go').onclick=eventMenu;
$('off').onclick=$('next').onclick=push;
$('home').onclick=home;
function stance(){
 if(r.crash)return 'Crash · Missed landing';
 return r.level?'Telemark':r.assisted?'Assisted Telemark':'Auto Telemark';
}
function total(i){return scores.reduce((sum,v,n)=>n%2===i?sum+Math.round(v*10):sum,0)/10}
function finish(){
 stopBuzz();screen('end');
 const id=r.level,old=records[id]||{dist:0,pts:0};
 if(!r.crash){
  records[id]={dist:Math.max(old.dist,r.distance),pts:Math.max(old.pts,r.points)};
  save('telemarkRecords',records);
 }
 if(match){
  scores.push(r.points);
  r.reaction=finishReaction(r,scores);
 }
 const final=match&&scores.length===6;
 const title=final?(total(0)===total(1)?'Tie game':'Player '+(total(0)>total(1)?1:2)+' wins'):
  r.crash?'Missed landing':match&&scores.length===5&&total(0)<=total(1)?(total(0)===total(1)?'Scores level':'Player 2 leads'):
  r.distance>old.dist&&old.dist?'New personal best':r.reaction==='pumps'?'Great jump':r.reaction==='head'?'Short jump':'Jump results';
 $('resultTitle').textContent=title;
 $('resultMeta').textContent=(match?'P'+(turn%2+1)+' • ROUND '+(1+Math.floor(turn/2)):'FREE PLAY')+'  /  '+winds[r.wind].toUpperCase()+(r.wind?'   '+profileName(r.profile):'');
 $('stats').innerHTML=[['Distance',r.distance+' m'],['Score',r.points+' pts'],['Takeoff',takeoffLabel(r)],['Flight',r.flight.toFixed(2)+' s']].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('');
 $('scores').innerHTML=stance()+' &nbsp; · &nbsp; '+(r.launch*3.6).toFixed(1)+' km/h · Style '+r.style+'/20'+(r.panic?'<br>Lost control in flight':'')+
 (match?'<table><tr><th>Player</th><th>1</th><th>2</th><th>3</th><th>Total</th></tr>'+[0,1].map(i=>'<tr><td>P'+(i+1)+'</td>'+[0,2,4].map(j=>'<td>'+(scores[j+i]??'–')+'</td>').join('')+'<td>'+total(i)+'</td></tr>').join('')+'</table>':'');
 $('watch').textContent=pad?'L · Replay':'Replay';
 $('home').textContent=pad?'B · Main menu':'Main menu';
 $('next').innerHTML='<kbd>A</kbd> '+(final?'New competition':match?'Player '+(scores.length%2+1)+' · To the beam':'Back to the beam');
}
$('watch').onclick=()=>{
 // A replay requested from the early scorecard includes the whole run-out.
 while(r.phase==='run')tick();
 screen('replay');replayT=0;
};
$('exitReplay').onclick=()=>screen('end');
function restart(){
 if(!match&&(state==='play'||state==='end')){stopBuzz();toBeam(true)}
}
function tab(device){
 capture=null;$('device').hidden=!device;$('instructions').hidden=device;
 $('controller').classList.toggle('on',device);$('guide').classList.toggle('on',!device);bindings();
}
function pause(){
 if($('options').open){$('options').close();return}
 if(state==='replay'){screen('end');return}
 stopBuzz();actions.clear();keys.clear();tab(false);
 $('leave').hidden=state!=='play'&&state!=='beam';$('retry').hidden=match||state==='beam';
 $('quit').textContent=match?'End competition':'Main menu';
 $('optionTitle').textContent=state==='play'?'Paused':'Controls';
 $('resume').textContent=state==='play'?'Resume':'Close';
 $('options').showModal();
}
$('options').onclose=()=>{capture=null;keys.clear();actions.clear();prev=null;lag=0};
$('setup').onclick=$('resume').onclick=pause;
$('guide').onclick=()=>tab(false);$('controller').onclick=()=>tab(true);
$('retry').onclick=()=>{pause();restart()};$('quit').onclick=()=>{pause();home()};
$('torsten').addEventListener('change',()=>{bindings();if(state==='menu')front()});
function bindings(){
 labels.menu=skiProfile.classic?'B · Menu':'B · Menu / jump';
 labels.jump=skiProfile.classic?'ZL · Jump / land':'ZL · Land';
 $('bindings').replaceChildren();
 for(const [id,name] of Object.entries(labels)){
  const b=document.createElement('button');b.textContent=name+' · '+(id===capture?'Press now':'#'+map[id]);
  b.onclick=()=>{capture=capture===id?null:id;listenAt=performance.now();bindings()};$('bindings').append(b);
 }
 $('restartLabel').textContent='Hold #'+map.restart+' (0.6 s)';
 $('pauseLabel').textContent=map.pause===8&&!skiProfile.classic&&!Object.values(map).includes(3)?'X or −':'#'+map.pause;
}
$('reset').onclick=()=>{capture=null;Object.assign(map,defaults);save('pad',map);bindings()};
for(const id of ['dead','strength']){
 const el=$(id);el.value=prefs[id];el.oninput=()=>{prefs[id]=+el.value;$(id+'Val').textContent=el.value+'%';save('prefs',prefs)};el.oninput();
}
function stopBuzz(){try{pad?.vibrationActuator?.reset()?.catch(()=>{})}catch{}}
async function buzz(power,time,test=false){
 try{
  if(!pad?.vibrationActuator?.playEffect)throw Error();
  const v=power*prefs.strength/100;
  const result=await pad.vibrationActuator.playEffect('dual-rumble',{duration:time,strongMagnitude:v,weakMagnitude:v*.84});
  if(test)$('feedback').textContent='Test '+result;
 }catch{if(test)$('feedback').textContent='Vibration unavailable on this connection.'}
}
$('buzz').onclick=()=>buzz(.82,270,true);

addEventListener('keydown',e=>{
 if(e.code==='Escape'){
  e.preventDefault();if(!e.repeat)pause();return;
 }
 if($('options').open)return;
 if(['Space','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 keys.add(e.code);
 if(e.repeat)return;
 if(e.code==='Enter')push();
 if(e.code==='KeyT')restart();
 if(e.code==='Space')actions.add('jump');
 if(e.code==='KeyB'||e.code==='KeyM')eventMenu();
 if(state==='menu')navigate(e.code);
});
function navigate(code){
 if(code==='ArrowUp'||code==='ArrowDown'){
  cursor=clamp(cursor+(code==='ArrowUp'?-1:1),0,settings().length);front();
 }
 if(code==='ArrowLeft'||code==='ArrowRight')adjust(Math.max(0,cursor),code==='ArrowRight'?1:-1);
}
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();if(state==='play'&&!$('options').open)pause()});
addEventListener('resize',()=>dirty=true);
function controller(ms=performance.now()){
 const pads=SnowRemote.connected(),player=playerIndex(),p=SnowRemote.forTurn(pads,player);
 const next=new Map(pads.map(device=>[device.index,device.buttons.map(b=>b.pressed||b.value>.45)]));
 const now=next.get(p?.index)||[],before=histories.get(p?.index)||now;
 const taps=now.map((v,i)=>v&&!before[i]);
 histories=next;
 if(pad&&pad.index!==p?.index){
  stopBuzz();
  if(state==='play'&&!$('options').open)pause();
 }
 pad=p;last=now;
 const pauseTap=taps[map.pause]||(!skiProfile.classic&&map.pause===8&&!Object.values(map).includes(3)&&taps[3]);
 const retry=retryHold(p,ms,!match&&!$('options').open&&(state==='play'||state==='end'));
 const status=match?(pads.length>1?'P'+(player+1)+' · Controller '+(player+1):'Shared controller'):'Controller ready';
 writeText('pad',p?'●  '+status:'');
 if(retry.fire){restart();return}
 if($('options').open){
  const which=taps.indexOf(true);
  if(which>=0)heard=which;
  writeText('hint',capture?(performance.now()-listenAt<4000?'Press the button for '+labels[capture]+'.':'No new input. Try another button or click again to cancel.'):'Select a control to remap it. Hold the restart button for 0.6 s. Duplicates swap places.');
  writeText('deviceName',p?p.id:'Connect your pad and press A');
  writeText('live','Last   '+(heard<0?'—':'#'+heard)+'  /  Held   '+(now.flatMap((v,i)=>v?['#'+i]:[]).join(' ')||'—')+'   /   Axes   '+(p?Array.from(p.axes).map(n=>n.toFixed(2)).join('   '):'—'));
  if(capture&&which>=0){
   const other=Object.keys(map).find(k=>map[k]===which);
   if(other)map[other]=map[capture];
   map[capture]=which;capture=null;save('pad',map);bindings();
  }else if(pauseTap)pause();
  return;
 }
 if(pauseTap){pause();return}
 if(taps[map.menu]){
  if(state==='play'){if(!skiProfile.classic&&r.phase==='inrun')actions.add('jump')}
  else eventMenu();
  return;
 }
 if(state==='end'&&taps[map.replay]){$('watch').click();return}
 if(taps[map.push]){push();return}
 if(state==='menu'){
  ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].forEach((dir,i)=>{if(taps[12+i])navigate(dir)});
 }else if(state==='play'){
  if(taps[map.jump])actions.add('jump');
 }
}
function inputs(){
 const key=k=>+keys.has(k);
 const axis=i=>{const v=pad?.axes[i]||0,d=prefs.dead*.01;return Math.sign(v)*clamp((abs(v)-d)/(1-d))};
 return {tuck:last[map.tuck]||key('ShiftLeft')||key('ShiftRight'),jump:actions.has('jump'),
  arms:[key('KeyA')-key('KeyD')*.4||-axis(0),key('KeyS')-key('KeyW')||axis(1),
  key('ArrowRight')-key('ArrowLeft')*.4||axis(2),key('ArrowDown')-key('ArrowUp')||axis(3)]};
}
function hud(){
 const air=r.phase==='air',run=r.phase==='run',w=r.air;
 const details=match?'P'+(turn%2+1)+'  /  Round '+(1+Math.floor(turn/2))+' of 3':'Free play  /  K120';
 const wind=r.wind?(w.cross<0?'← ':'→ ')+abs(w.cross).toFixed(1)+' m/s  ·  '+(w.head<0?'Tail ':'Head ')+abs(w.head).toFixed(1):'Calm';
 $('info').innerHTML=details+'<br><small>'+wind+'</small>';
 const spd=air?hypot(r.v,r.vy,r.vx):r.v;
 $('speed').innerHTML='<b>'+Math.round(spd*3.6)+'</b> km/h<br><small>'+(air?r.flight.toFixed(1)+' s  ·  '+Math.round(metres(r.z))+' m':run?r.distance+' m':'Inrun')+'</small>';
 let main='',sub='',extra='',hot=false;
 if(!air&&!run){
  const t=lipTime(r);
  main=r.jumpAge!==null?'Extending':t<.28?'JUMP':t>jumpWindow&&r.tooSoon>r.time?'Too early · Try again':r.tuck>.5?'Tucked':'Hold tuck';
  sub=pad?'ZR tuck   ·   '+(skiProfile.classic?'ZL':'B')+' jump':'Shift tuck   ·   Space jump';
  if(t<2.5){
   const u=clamp(1-t/.66);
   extra='<div class="track"><span style="left:'+u*100+'%"></span></div>';hot=u>=.65&&u<=.82;
  }
 }else if(air){
  const trigger=pad?'ZL':'Space';
  const required=r.level>0&&!r.assisted;
  if(r.flare){
   main=stance();sub='Arms out for balance';hot=true;
  }else if(required&&r.eta<1.35){
   main='Tap '+trigger+' to land';
   sub='Release and press again before touchdown';
  }else{
   main=r.flight<.85?takeoffLabel(r):r.panic?'Flailing':r.tuck<.5?'Hold flight position':
    abs(r.roll)>.14?(r.roll>0?'Right hand ↘':'Left hand ↙'):r.pitch<-.14?'Nose low':r.pitch>.14?'Nose high':'Glide';
   sub=(r.arms[0]<-.24&&r.arms[2]<-.24?'Low drag':pad?'Trim inward':'D + ← trim')+'   ·   '+
    (required?'Tap '+trigger+' to land':r.assisted?'Landing queued':'Auto landing');
  }
 }else{
  main=stance();sub=r.distance+' m   ·   '+r.flight.toFixed(2)+' s';
 }
 $('balance').hidden=!air;
 $('bank').style.transform='rotate('+r.roll+'rad)';
 $('dot').style.transform='translate('+r.yaw*135+'px,'+(-r.pitch*82)+'px)';
 $('notice').classList.toggle('urgent',air&&r.level>0&&!r.assisted&&r.eta<1.35);
 $('notice').classList.toggle('hot',hot);$('notice').innerHTML=main+'<small>'+sub+'</small>'+extra;
}
function tick(){
 const phase=r.phase;
 step(r,inputs());actions.clear();
 if(phase==='inrun'&&r.phase==='air')stopBuzz();
 if(phase==='air'&&r.phase==='run')buzz(r.crash?1:clamp(.35+r.impact*.04),r.crash?245:135);
 if(phase==='inrun'&&r.phase==='inrun'&&r.time>rumble){buzz(.064+.13*clamp(r.v/26),104);rumble=r.time+.1}
 if(frames.length===0||r.time-frames.at(-1).time>=.032)frames.push({...r,arms:r.arms.slice()});
 if(state==='play'&&r.points!==undefined)finish();
}
function loop(ms){
 const elapsed=prev===null?0:clamp((ms-prev)/1000,0,.14);prev=ms;
 controller(ms);
 if(!$('options').open){
  if(state==='play'||state==='end'&&r.phase==='run'){
   lag+=elapsed;
   while(lag>=dt&&r.phase!=='done'){lag-=dt;tick()}
   if(state==='play')hud();dirty=true;
  }
  if(state==='replay'){
   const frame=frames[Math.floor(replayT)];
   if(!frame)screen('end');
   else{
    replayT+=elapsed*30*(frame.phase==='inrun'&&frame.z<-12?2:frame.run>1.2?2:.63);
    draw(frame,false,true);dirty=false;
   }
  }
  if(dirty){draw(r,state==='menu');dirty=false}
 }
 requestAnimationFrame(loop);
}
front();toBeam();requestAnimationFrame(loop);
