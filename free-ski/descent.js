'use strict';
let selected=0,r=skier(),menu=true,prev=0,bank=0,pad=null,old=[],retry=0,sectionHold=0,best=0;
const panel=$('panel'),keys=new Set(),pressed=new Set(),poll=SnowRemote.reader(()=>9),sectionRetry=SnowRemote.reader(()=>8);
const mountainName=hill.falcon?'Falcon Ridge':'Skyfall Glacier';
document.title=mountainName+' · SnowWorld Free Ski';
document.querySelector('h1').innerHTML=hill.falcon?'Falcon<br><em>Ridge</em>':'Skyfall<br><em>Glacier</em>';
$(hill.falcon?'falconChoice':'skyfallChoice').setAttribute('aria-current','page');
$('snow').setAttribute('aria-label',mountainName+' ski slope');
$('mountainName').textContent=mountainName;
$('count').textContent=hill.falcon?'3 + 4':'6';
$('mix').textContent=hill.falcon?'Big + small':'Big jumps';
$('routes').textContent=hill.falcon?'Go left at Bell Tower for Zermatt. Turn downhill at the crossing to ski under the stone arch. Tuck in the right chute at Overdrive for 260 km/h. Follow the tree trails into the finish village.':'Follow the orange bypass left at Timber Gap and right at Raven Woods.';
const storage=hill.falcon?'snowworld.falcon.distance.1':'snowworld.skyfall.distance.1';
try{best=Number(localStorage.getItem(storage))||0}catch{}
const write=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
const metres=n=>Math.round(n).toLocaleString('en-US')+' m';
const point=z=>[z/hill.length*100,-hill.height(hill.center(z),z)/hill.drop*100];
const line=Array.from({length:242},(_,i)=>point(i*hill.length/241).join(',')).join(' ');
$('profile').innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="wash" x2="0%" y2="100%"><stop stop-color="#57fbd4" stop-opacity=".4"/><stop offset="1" stop-color="#57fbd4" stop-opacity=".04"/></linearGradient></defs><polygon fill="url(#wash)" points="0,100 '+line+' 100,100"/><polyline points="'+line+'" stroke="#89fae9" stroke-width="1.8" vector-effect="non-scaling-stroke" fill="none"/></svg>';
const dots=[{z:0,name:'Full descent'},...hill.jumps].map((j,i)=>{
 const el=document.createElement('button'),[x,y]=point(j.z);
 el.style.left=x+'%';el.style.top=y+'%';el.title=j.name;
 el.setAttribute('aria-label',j.name);el.onclick=()=>choose(i);$('profile').append(el);
 if(i){const mark=document.createElement('span');mark.style.left=100*hill.along(j.z)/hill.distance+'%';$('strip').append(mark)}
 return el;
});
write('length',(hill.distance/1000).toFixed(2)+' km');write('drop',metres(hill.drop));
function clear(){keys.clear();pressed.clear();retry=0;sectionHold=0;bank=0}
function choose(i){
 selected=(i+dots.length)%dots.length;
 const j=hill.jumps[selected-1];
 write('startLabel',j?'Jump practice   /   0'+selected:'Starting point');
 write('location',j?j.name+'  ·  '+j.kind:'Full descent');
 dots.forEach((d,k)=>d.classList.toggle('on',k===selected));
 r=skier(selected);startAt(r.z);clear();
}
function showMenu(){
 panel.close();menu=true;document.body.className='menu';$('front').hidden=false;$('hud').hidden=true;
 choose(selected);
}
let sound;
function audioOn(){
 try{
  if(!sound){
   const ctx=new AudioContext(),buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buf.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   const src=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
   src.buffer=buf;src.loop=true;gain.gain.value=0;
   src.connect(filter).connect(gain).connect(ctx.destination);src.start();
   sound={ctx,filter,gain};
  }
  sound.ctx.resume().catch(()=>{});
 }catch{}
}
function audioFrame(){
 if(!sound)return;
 const {ctx,filter,gain}=sound,t=ctx.currentTime;
 const cut=abs(r.turn)+r.brake+r.edge;
 filter.frequency.setTargetAtTime(r.air?330:580+cut*600+r.landed*4200,t,.06);
 gain.gain.setTargetAtTime(menu||panel.open?0:min(1,r.speed/44)*(.075+.05*cut+r.landed*.72),t,.05);
}
function go(index=selected){
 panel.close();menu=false;document.body.className='';$('front').hidden=true;$('hud').hidden=false;
 r=skier(index);startAt(r.z);advance(r,{push:true});audioOn();clear();
}
function record(distance){
 if(distance<=best)return;
 best=distance;
 try{localStorage.setItem(storage,String(best))}catch{}
}
function pause(){
 if(panel.open)return;
 clear();const done=r.finished;
 $('keys').hidden=done;$('results').hidden=!done;$('back').hidden=menu;
 write('panelTitle',menu?'Controls':done?'Run complete':'Paused');
 write('resume',menu?'Back to glacier':done?'Ski again':'Resume');
 if(done){
  const longest=Math.max(0,...r.log.map(f=>f.distance));
  record(longest);
  $('results').innerHTML='<p>'+metres(hill.distance-hill.along(r.start?hill.jumps[r.start-1].start:0))+' skied   ·   '+r.clock.toFixed(1)+' s   ·   '+Math.round(r.peak*3.6)+' km/h peak</p><table><tr><th>Launch</th><th>Distance</th><th>Air time</th></tr>'+
   hill.jumps.slice(Math.max(0,r.start-1)).map(j=>{
    const f=r.log.find(l=>l.feature===j&&l.height>2&&abs(l.x)<42);
    return '<tr><td>'+j.name+'</td><td>'+(f?metres(f.distance):'Skied')+'</td><td>'+(f?f.time.toFixed(1)+' s':'—')+'</td></tr>';
   }).join('')+'</table><p>Longest flight <strong>'+metres(longest)+'</strong> &nbsp; Personal best <strong>'+metres(best)+'</strong></p>';
 }
 panel.showModal();$('resume').focus({preventScroll:true});audioFrame();
}
function resume(){
 if(r.finished){go(r.start);return}
 panel.close();clear();
}
$('back').onclick=showMenu;
$('help').onclick=pause;$('resume').onclick=resume;
$('prev').onclick=()=>choose(selected-1);$('next').onclick=()=>choose(selected+1);
$('start').onclick=()=>go();
panel.oncancel=e=>{e.preventDefault();if(r.finished)showMenu();else resume()};
addEventListener('blur',()=>{clear();if(!menu)pause()});
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||panel.open)return;
 if(e.code==='Escape'){e.preventDefault();pause();return}
 if(e.code==='Enter'&&document.activeElement.matches('button:focus-visible'))return;
 if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(e.code))e.preventDefault();
 if(e.code==='KeyF')sectionHold=performance.now();
 if(e.code==='KeyT')retry=performance.now();
 keys.add(e.code);pressed.add(e.code);
});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyT')retry=0;if(e.code==='KeyF')sectionHold=0});
function input(t){
 const pads=SnowRemote.connected(),last=pad;
 pad=pads.find(p=>p.index===pad?.index)||pads[0]||null;
 const state=poll(pad,t,!menu&&!panel.open);
 const legacy=skiProfile.classic,pauseKey=legacy?8:3;
 const section=sectionRetry(pad,t,!legacy&&!menu&&!panel.open&&state.button!==8);
 const buttons=pad?.buttons.map(SnowRemote.down)||[];
 if(last&&pad?.index!==last.index&&!menu)pause();
 const tap=buttons.map((v,i)=>v&&!old[i]&&i!==state.button);old=buttons;
 const axis=n=>{const v=pad?.axes[n]||0;return Math.sign(v)*clamp((abs(v)-.12)/.88)};
 const held=(...codes)=>+codes.some(c=>keys.has(c)),hit=(...codes)=>codes.some(c=>pressed.has(c));
 write('startKey',pad?'A':'Enter');
 $('help').querySelector('kbd').textContent=pad?(legacy?'−':'X'):'Esc';
 if(panel.open){
  if(tap[12]||tap[13]){
   const focus=[...r.finished?[]:[$('torsten')],$('resume'),...menu?[]:[$('back')]];
   focus[(focus.indexOf(document.activeElement)+(tap[12]?-1:1)+focus.length)%focus.length].focus();
  }
  if(tap[1])document.activeElement?.click();
  else if(tap[0]||tap[pauseKey])r.finished?showMenu():resume();
  return;
 }
 if(tap[pauseKey]){pause();return}
 if(menu){
  if((last&&(tap[12]||tap[13]))||hit('ArrowUp','ArrowDown'))$(hill.falcon?'skyfallChoice':'falconChoice').click();
  else if(tap[14]||hit('ArrowLeft','KeyA'))choose(selected-1);
  else if(tap[15]||hit('ArrowRight','KeyD'))choose(selected+1);
  else if(tap[1]||tap[6]||hit('Enter','Space','KeyZ'))go();
  return;
 }
 if(state.fire||retry&&t-retry>=600){go(0);return}
 if((legacy&&tap[3])||section.fire||(sectionHold&&t-sectionHold>=600)){
  // The approach to the next feature belongs to that section too.
  const next=hill.jumps[r.next];
  go(next&&r.z>=next.start?next.i+1:r.attempt||1);return;
 }
 return {steer:held('KeyA','ArrowLeft')-held('KeyD','ArrowRight')-axis(0),look:held('KeyJ')-held('KeyK')-axis(2),tilt:-axis(3),
  push:tap[6]||hit('KeyZ'),tuck:buttons[7]||held('KeyX','ArrowUp'),brake:buttons[5]||held('KeyR','ArrowDown'),
  flip:buttons[1]||held('KeyQ'),eagle:buttons[legacy?0:6]||held('KeyE'),daffy:buttons[2]||held('KeyC'),
  sharp:buttons[skiProfile.sharp]||held('ShiftLeft','ShiftRight'),slide:buttons[skiProfile.stop]||held('KeyY'),stop:tap[skiProfile.stop]||hit('KeyY'),jump:tap[skiProfile.jump]||hit('Space','KeyL')};
}
function tricks(f){
 if(!f?.eligible)return '';
 const moves=[];
 if(f.flips||f.rotating)moves.push((f.flips+Number(!!f.rotating))+'× Backflip');
 if(f.didEagle)moves.push('Spread eagle');
 if(f.didDaffy)moves.push('Daffy');
 return moves.join(' + ');
}
function hud(){
 const j=hill.jumps[r.next],d=j?hill.along(j.z)-hill.along(r.z):hill.distance-hill.along(r.z);
 const f=r.flight||r.latest,inFlight=!!r.flight;
 $('fill').style.width=100*hill.along(r.z)/hill.distance+'%';
 const crossing=r.flight?.feature,pass=hill.pass?.(r.z);
 write('upnext',crossing?crossing.name+'   ·   '+crossing.kind:(j?'0'+(j.i+1)+'  '+j.name:'Finish')+'   ·   '+metres(d));
 const bypass=j?.side&&j.z-r.z<510;
 write('tip',pass?(pass.u>307?'Narrow exit ahead':pass.u<30?'Snow Roll   /   Ice tunnel':'Snow Roll   /   Crevasse'):crossing?'':r.trees?'Deep snow':bypass?(j.side>0?'← Bypass left':'Bypass right →')+'   /   '+(j===hill.village?'Village trail':j===hill.fast?'260 km/h chute':'Forest jump'):j&&d<450?j.kind+(hill.falcon&&!j.big?'  ·  Teal line':'  ·  Jump at orange line'):'');
 write('km',String(Math.round(r.speed*3.6)));
 $('meter').style.setProperty('--pct',min(100,r.speed*360/(hill.limit?.(r.x,r.z,r.overdrive)??200))+'%');
 write('motion',r.finished?'Finished':r.air>.2?f?.landing?'Landing':f?.eligible?'Trick zone':'Airborne':r.sliding?'Ice slide':r.stop?'Hockey stop':r.sharp>.4?'Sharp turn':r.brake>.35?'Pizza brake':r.tuck>.5?'Tuck':'Free ski');
 $('air').hidden=!(inFlight?f.time>.22:f&&r.clock-f.when<4.4);
 if(!$('air').hidden){
  write('jumpName',f.ice?'Ice fracture':tricks(f)||(f.feature?.name||'Free jump')+(inFlight?'  ·  In flight':'  ·  Landed'));
  write('range',metres(f.distance));
  write('flight',f.time.toFixed(1)+' s   ·   '+metres(inFlight?r.air:f.height)+(inFlight?' above snow':' peak'));
 }
 const prompt=r.finished?'':r.stop||r.started&&!r.air&&r.speed<.5?(pad?'ZL':'Z')+'  Pole push to resume':!pass&&!inFlight&&j&&d<26&&abs(r.x)<25?(pad?(skiProfile.classic?'L':'B'):'Space')+'   Jump':'';
 $('pop').hidden=!prompt;write('pop',prompt);
 write('hint',pass?'Hold '+(pad?(skiProfile.classic?'Y':'L'):'Y')+' to slide sideways and slow down':inFlight&&f.eligible?(f.landing?'Automatic landing':pad?'A  Flip   •   '+(skiProfile.classic?'B':'ZL')+'  Eagle   •   Y  Daffy':'Q  Flip   •   E  Eagle   •   C  Daffy'):pad?'ZR  Tuck    •    '+(skiProfile.classic?'L  Jump    •    X':'B  Jump    •    Hold −')+'  Retry jump':'X  Tuck    •    Space  Jump    •    Hold F  Retry jump');
}
function render(delta,t){
 if(!menu)hud();
 cavernLight(r);iceImpacts(r);riverImpacts(r);pose(r,hill,t);tracksBehind(r,hill);view(r,menu,delta);cableCars(t);
 renderer.render(scene,camera);
}
function frame(t){
 const elapsed=clamp((t-prev)/1000,0,.18);prev=t;bank+=elapsed;
 if(bank>=dt){
  const k=input(t);pressed.clear();
  while(bank>=dt){
   bank-=dt;
   if(!k||menu||panel.open)continue;
   const last=r.latest;
   advance(r,k);k.stop=k.push=k.jump=false;
   if(r.latest!==last)record(r.latest.distance);
  }
 }
 audioFrame();
 if(!panel.open){
  render(elapsed,t/1000);
  if(r.finished&&r.speed<.01)pause();
 }
 requestAnimationFrame(frame);
}
function resize(){renderer.setSize(innerWidth,innerHeight,false);render(1,prev/1000)}
showMenu();addEventListener('resize',resize);resize();requestAnimationFrame(frame);