'use strict';
const padIcon='<svg><use href="#pad"/></svg>';
const read=(key,otherwise)=>{try{return localStorage.getItem('moguls.'+key)??otherwise}catch{return otherwise}};
function save(key,v){try{localStorage.setItem('moguls.'+key,v)}catch{}}
let mode=M.clamp(+read('event',0)||0,0,2),hard=read('hard','0')==='1';
let state='home',previous='home',helpBack='home',ski=[],clock=0,delay=0,acc=0,elapsed=0,resultHold=0;
let focusButton=0,lastPadInfo='',pads=[null,null],connected=[null,null];
const keys=new Set(),taps=new Set(),old=[[],[]],retryPoll=[0,1].map(()=>SnowRemote.reader(()=>9));
const empty=()=>({}),pending=[empty(),empty()];
const kb=[
  ['KeyZ','KeyX','Space','KeyQ','KeyE','KeyA','KeyD','KeyW','KeyS','KeyF','KeyH','KeyT','KeyG'],
  ['Comma','Period','Enter','KeyU','KeyO','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyL','KeyI','KeyK']
];
const playerName=i=>i?(mode===1?'CPU':'Player 2'):(mode===0?'Practice':'Player 1');
const scoreKey=()=> 'best.'+mode+'.'+Number(hard);
function options(){
  for(const [id,index] of [['modes',mode],['levels',Number(hard)]])
    [...$(id).children].forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
  $('start').children[1].textContent=['Start practice','Race CPU','Start duel'][mode];
  $('explain').textContent=hard?'Tap A again in flight. A late or missed landing ends your run.':'Automatic landings. Try any trick without crashing.';
  const best=+read(scoreKey(),0);
  $('pb').textContent=best?'Best score   '+best.toFixed(2)+' / 100':'';
  save('event',mode);save('hard',+hard);lastPadInfo='';
}
[...$('modes').children].forEach((b,i)=>b.onclick=()=>{mode=i;options()});
[...$('levels').children].forEach((b,i)=>b.onclick=()=>{hard=!!i;options()});
$('start').onclick=begin;$('help').onclick=help;$('pause').onclick=pause;
function closePanel(){$('modal').hidden=true;$('panel').innerHTML='';document.activeElement.blur()}
function home(){
  state='home';closePanel();options();
  $('home').hidden=false;$('pause').hidden=$('live').hidden=$('count').hidden=true;
  document.body.className='';ski=[];
}
function overlay(title,eyebrow,html,buttons){
  $('panel').innerHTML='<div class="eyebrow"><i></i>'+eyebrow+'</div><h2>'+title+'</h2>'+html+'<div class="actions"></div>';
  const actions=$('panel').lastElementChild;
  for(const [i,[label,fn]] of buttons.entries()){
    const b=document.createElement('button');b.className=i===0?'primary':'text';
    b.innerHTML=(i===0?'<b>A</b>':'')+label;b.onclick=fn;actions.append(b);
  }
  focusButton=0;$('modal').hidden=false;$('panel').scrollTop=0;actions.firstChild.focus({preventScroll:true});
}
function help(){
  helpBack=state;state='help';
  overlay('How to ski','Dual moguls',`
  <p><strong>Through the bumps</strong> · Tap the shown trigger as the bar fills and turns yellow. Release before tapping again. Use the left stick for small adjustments.</p>
  <p><strong>On the ramp</strong> · Tap A once when JUMP appears. Combine sticks with shoulders or triggers after takeoff. Try a backflip with a grab.</p>
  <table><tr><th>Move</th><th>VOYEE</th><th>Red keys</th><th>Blue keys</th></tr>
  <tr><td>Turn left / right</td><td>ZL / ZR</td><td>Z / X</td><td>, / .</td></tr>
  <tr><td>Jump / land</td><td>A</td><td>Space</td><td>Enter</td></tr>
  <tr><td>Steer / spin</td><td>LS ← →</td><td>A / D</td><td>← / →</td></tr>
  <tr><td>Front / backflip</td><td>LS ↑ ↓</td><td>W / S</td><td>↑ / ↓</td></tr>
  <tr><td>Spread / daffy</td><td>RS ↑ ↓</td><td>T / G</td><td>I / K</td></tr>
  <tr><td>Twister</td><td>RS ← →</td><td>F / H</td><td>J / L</td></tr>
  <tr><td>Grab</td><td>L / R</td><td>Q / E</td><td>U / O</td></tr>
  <tr><td>Cork / cross skis</td><td>ZL or ZR / both</td><td>Z / X</td><td>, / .</td></tr></table>
  <p><strong>Beginner</strong> lands automatically. <strong>Intermediate</strong> requires a fresh A press in the air, before the landing bar runs out. You can press early to play it safe.</p>
  <p>Turns 50 · Air 25 · Speed 25. Change your second trick to avoid a repeat penalty. X or Esc pauses. Hold + or Backspace to restart.</p>
  <p>Use the D-pad to choose the event and difficulty. Y opens controls. Press a button on each pad before a duel.</p>`,[['Got it',backHelp]]);
}
function backHelp(){if(helpBack==='paused')pause();else home()}
function begin(){
  closePanel();state='ready';document.body.className='riding';
  $('home').hidden=true;$('live').hidden=$('pause').hidden=$('count').hidden=false;
  delay=3;clock=0;acc=0;resultHold=0;
  ski=Array.from({length:mode===0?1:2},(_,i)=>M.create(i,hard));
  for(const [i,sk] of skiers.entries()){
    sk.root.visible=sk.shadow.visible=i<ski.length;sk.root.scale.setScalar(1);
    sk.spray.visible=false;pending[i]={};
  }
  $('live').innerHTML=ski.map((p,i)=>`<div class="view" style="--lane:${i?'#459dff':'#ff414c'}">
    <div class="tag">${playerName(i)} <small> · ${i?'BLUE':'RED'}</small></div>
    <div class="time"></div><div class="track"><b></b><i style="left:17.6%"></i><i style="left:76.8%"></i></div>
    <div class="meter"></div><div class="guide"></div><div class="call"></div><div class="finish" hidden></div></div>`).join('');
  for(const [i,p] of ski.entries()){
    p.els={};for(const key of ['time','meter','track','guide','call','finish'])p.els[key]=$('live').children[i].querySelector('.'+key);
  }
  hud();
}
function pause(reason=''){
  if(state==='ready'||state==='run')previous=state;
  state='paused';
  overlay('Heat paused','Summit Park',`<p>${typeof reason==='string'&&reason?reason:'Take a break. Both lanes are frozen.'}</p>`,
    [['Resume',resume],['Controls',help],['Restart',begin],['Menu',home]]);
}
function resume(){state=previous;closePanel();acc=0}
function results(){
  state='done';$('pause').hidden=true;
  const fast=mode===0?24.5:Math.min(...ski.map(p=>p.end==='finish'?p.time:Infinity));
  const scores=ski.map(p=>M.rating(p,fast));
  const totals=scores.map(s=>Math.round(s.total*100));
  let title=ski[0].end==='crash'?'Crash out':'Practice complete';
  if(mode)title=totals[0]===totals[1]?(totals[0]?'Dead heat':'Both skiers crashed'):playerName(totals[0]>totals[1]?0:1)+' wins';
  const best=max(...scores.slice(0,mode===2?2:1).map(s=>s.total));
  const record=best>+read(scoreKey(),0);if(record)save(scoreKey(),best);
  const row=(label,fn)=>'<tr><td>'+label+'</td>'+ski.map((p,i)=>'<td>'+fn(p,scores[i])+'</td>').join('')+'</tr>';
  overlay(title,hard?'Intermediate':'Beginner',`<table class="summary"><tr><th>Summit Park</th>${ski.map((p,i)=>'<th>'+playerName(i)+'</th>').join('')}</tr>`+
    row('Time',p=>p.end==='crash'?'DNF':p.time.toFixed(2)+' s')+row('Turns hit',p=>p.hits+' / '+M.bends.length)+
    row('Turns · 50',(p,s)=>s.tech.toFixed(2))+row('Air · 25',(p,s)=>s.air.toFixed(2))+row('Speed · 25',(p,s)=>s.speed.toFixed(2))+
    row('Total',(p,s)=>p.end==='crash'?'DNF':s.total.toFixed(2))+'</table>'+
    ski.map((p,i)=>'<p><strong>'+playerName(i)+'</strong> · '+p.jumps.map(j=>j.name+' ('+(j.crash?'crash':j.score.toFixed(1))+')').join(' / ')+(p.end==='crash'?' · Press A a second time earlier in flight.':'')+'</p>').join('')+
    (record?'<p><strong>New best score</strong></p>':''),[[mode?'Rematch':'Try again',begin],['Main menu',home]]);
}
function textIn(el,value){if(el.textContent!==value)el.textContent=value}
function htmlIn(el,value){if(el.__html!==value){el.innerHTML=value;el.__html=value}}
function hud(){
  $('count').hidden=state!=='ready' && clock>.48;
  textIn($('count'),state==='ready'?Math.ceil(delay):'GO!');
  for(const p of ski){
    const e=p.els, cpu=mode===1&&p.i===1;
    const pad=!!pads[p.i]||cpu, a=pad?'A':p.i?'Enter':'Space';
    textIn(e.time,p.time.toFixed(2)+' s');
    e.track.firstElementChild.style.width=M.clamp(p.d/M.length)*100+'%';
    htmlIn(e.meter,'<strong>'+Math.round(p.speed*3.6)+'</strong> <span>KM/H</span><br>'+p.hits+' / '+M.bends.length+' turns');
    const f=p.air, k=M.bends[p.turn],d=M.lips[p.next]-p.d;
    let hint='',sub='',bar=-1,now=false,feedback=p.ttl>0?p.msg:'';
    if(p.end){
      e.finish.hidden=false;
      htmlIn(e.finish,p.end==='finish'?'Finish <small>'+p.time.toFixed(2)+' s · '+p.hits+(p.hits===1?' turn':' turns')+'</small>':'Crash out<small>'+p.msg+'</small>');
      feedback='';
    }else if(f){
      feedback=f.hit?f.kind:'Ride over';
      const left=f.duration-f.t;
      if(f.landing){hint='Landing set';sub='Skis forward'}
      else if(hard){
        now=left<.8;bar=M.clamp((left-.155)/(f.duration-.155));
        hint='<b>'+a+'</b> · Land';sub=left<.155?'Too late':left<.8?'Press now':'Trick, then press again';
      }else{hint='Auto landing';sub=f.hit?'Sticks + shoulders':'Get ready for turns';bar=left/f.duration}
    }else if(d<=13.2 && (!k||k.d>M.lips[p.next])){
      const ready=d<=9;
      now=ready&&!p.armed;
      hint=p.armed?'Jump set':ready?'<b>'+a+'</b> · JUMP':'Jump ahead';
      sub=p.armed?'Tricks after takeoff':ready?'Tap once':Math.ceil(d)+' m';bar=1-M.clamp(d/13.2);
      feedback='';
    }else if(k && k.d-p.d<11){
      const dist=k.d-p.d,dir=k.dir,button=pad?(dir<0?'ZL':'ZR'):p.i?(dir<0?',':'.'):(dir<0?'Z':'X');
      hint=dir<0?'← &nbsp; <b>'+button+'</b> &nbsp; Left':'Right &nbsp; <b>'+button+'</b> &nbsp; →';
      now=dist<=2.18;bar=M.clamp((5-dist)/4.5);
    }else if(p.d>=245)hint='Finish';
    if(state==='ready'&&!cpu)sub='Tap when yellow';
    e.guide.hidden=!hint||cpu;
    if(!e.guide.hidden){
      e.guide.classList.toggle('now',now);
      htmlIn(e.guide,hint+(sub?'<small>'+sub+'</small>':'')+(bar>=0?'<i></i>':''));
      e.guide.style.setProperty('--fill',Math.round(bar*100)+'%');
    }
    e.call.hidden=!feedback;
    if(feedback)textIn(e.call,feedback);
  }
}
function gameInputs(i){
  const pad=pads[i],held=n=>!!(pad&&SnowRemote.down(pad.buttons[n]));
  const b=Array.from({length:16},(_,n)=>held(n));
  const edge=b.map((v,n)=>v&&!old[i][n]);old[i]=b;
  const k=kb[i],key=n=>keys.has(k[n]),axis=(n,lo,hi)=>{
    const v=pad?.axes[n]||0;
    return Number(key(hi))-Number(key(lo))||(abs(v)>.18?v:0);
  };
  return {edge,left:edge[6]||taps.has(k[0]),right:edge[7]||taps.has(k[1]),
    a:edge[1]||taps.has(k[2]),zl:b[6]||key(0),zr:b[7]||key(1),
    l:b[4]||key(3),r:b[5]||key(4),x:axis(0,5,6),y:axis(1,7,8),rx:axis(2,9,10),ry:axis(3,11,12)};
}
let restartAt=null;
function input(now){
  const list=SnowRemote.connected();
  const playing=state==='run'||state==='ready';
  for(let i=0;i<2;i++){
    if(connected[i]!=null && !list.some(p=>p.index===connected[i])){
      if(playing && (!i||mode===2))pause('Controller disconnected. Reconnect, or use the keyboard to continue.');
      connected[i]=null;old[i]=[];
    }
  }
  if(state==='home')connected=[list[0]?.index??null,list[1]?.index??null];
  pads=[0,1].map(i=>list.find(p=>p.index===connected[i])||null);
  // Keep an existing device assigned to its lane when the other disconnects.
  for(const p of list)if(!pads.includes(p)){
    const i=pads.indexOf(null);if(i>=0){pads[i]=p;connected[i]=p.index;old[i]=[];}
  }
  const info=pads.map(p=>p?'Pad '+(p.index+1):'Keyboard');
  const status=mode===2?'P1 '+info[0]+' · P2 '+info[1]:info[0];
  if(lastPadInfo!==status){$('devices').innerHTML=padIcon+status;lastPadInfo=status}
  const controls=[gameInputs(0),gameInputs(1)];
  const hit=n=>controls.some(c=>c.edge[n]);
  const esc=taps.has('Escape')||hit(3),back=hit(0);
  let progress=0,fire=false;
  for(let i=0;i<2;i++){
    const r=retryPoll[i](pads[i],now,playing&&(!i||mode===2));
    progress=max(progress,r.progress);fire||=r.fire;
  }
  if(keys.has('Backspace')&&playing){
    if(restartAt===null)restartAt=now;
    if(restartAt!==Infinity){
      progress=max(progress,(now-restartAt)/600);
      if(progress>=1){fire=true;restartAt=Infinity}
    }
  }else restartAt=null;
  $('retry').hidden=progress<=0||!playing;$('retry').lastElementChild.value=progress;
  if(fire)begin();
  else if(state==='home'){
    const dx=Number(hit(15)||taps.has('ArrowRight'))-Number(hit(14)||taps.has('ArrowLeft'));
    if(dx){mode=(mode+3+dx)%3;options()}
    if(hit(12)||hit(13)||taps.has('ArrowUp')||taps.has('ArrowDown')){hard=!hard;options()}
    if(hit(2)||taps.has('KeyH'))help();
    else if(hit(1)||taps.has('Enter')||taps.has('Space'))begin();
  }else if(state==='help'||state==='paused'||state==='done'){
    const buttons=$('panel').querySelectorAll('button');
    const dx=Number(hit(15)||hit(13)||taps.has('ArrowRight')||taps.has('ArrowDown'))-Number(hit(14)||hit(12)||taps.has('ArrowLeft')||taps.has('ArrowUp'));
    if(dx){focusButton=(focusButton+buttons.length+dx)%buttons.length;buttons[focusButton].focus()}
    if(esc||back){if(state==='help')backHelp();else if(state==='paused')resume();else home()}
    else if(hit(1)||taps.has('Enter')||taps.has('Space'))(document.activeElement.matches('#panel button')?document.activeElement:buttons[focusButton]).click();
  }else if(esc)pause();
  else if(state==='run'){
    controls.forEach((c,i)=>{
      for(const key of ['a','left','right'])c[key]||=pending[i][key]||false;
      pending[i]=c;
    });
  }
  taps.clear();
}
function simulate(realDt){
  if(state==='ready'){
    delay-=realDt;if(delay<=0){state='run';acc=0}
    hud();return;
  }
  if(state!=='run')return;
  acc+=realDt;
  while(acc>=M.STEP){
    clock+=M.STEP;acc-=M.STEP;
    for(const [i,p] of ski.entries()){
      const c=i===1&&mode===1?M.rival(p):pending[i];
      M.step(p,c);c.left=c.right=c.a=false;
    }
    if(ski.every(p=>p.end))resultHold+=M.STEP;
    if(resultHold>1.25){results();return}
  }
  hud();
}
function paint(){
  const w=innerWidth,h=innerHeight;
  renderer.setScissorTest(false);
  if(!ski.length){
    showcase(elapsed,w/h);renderer.setViewport(0,0,w,h);renderer.render(scene,cam);return;
  }
  for(const p of ski)place(p,clock);
  renderer.setScissorTest(true);
  for(const [i,p] of ski.entries()){
    const rect=$('live').children[i].getBoundingClientRect();
    const x=Math.round(rect.left),y=h-Math.round(rect.bottom),sw=Math.ceil(rect.width),sh=Math.ceil(rect.height);
    renderer.setScissor(x,y,sw,sh);renderer.setViewport(x,y,sw,sh);
    chase(p,sw/sh);renderer.render(scene,cam);
  }
}
let last=0;
function frame(now){
  const dt=min(.1,(now-last)/1000);last=now;elapsed+=dt;
  input(now);simulate(dt);paint();requestAnimationFrame(frame);
}
function resize(){renderer.setSize(innerWidth,innerHeight)}
addEventListener('resize',resize);
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.code==='Tab'||(state==='home'&&e.target.matches('button:focus-visible,a:focus-visible') && (e.code==='Enter'||e.code==='Space')))return;
  if(e.code.startsWith('Arrow')||['Space','Enter','Backspace'].includes(e.code))e.preventDefault();
  if(!e.repeat){taps.add(e.code);keys.add(e.code)}
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{
  keys.clear();taps.clear();
  if(state==='run'||state==='ready')pause();
});
resize();home();requestAnimationFrame(frame);
