'use strict';
// All distances are metres. The skier travels along a closed arc-length table.
const Nordic=(()=>{
 const {sin,cos,PI,hypot,min,max,abs,exp}=Math,TAU=2*PI;
 const clamp=(x,a,b)=>max(a,min(x,b)),ease=t=>(1-cos(PI*clamp(t,0,1)))*.5;
 const dt=1/120,penalty=4,spacing=1.45,radius=.47;
 const routes=[
  {name:'Pine Run',length:260,points:[[0,0],[0,24],[8,41],[26,49],[44,42],[63,43],[74,28],[68,9],[55,0],[51,-18],[37,-32],[15,-31],[2,-21],[0,-11]],
   heights:[[0,0],[24,0],[79,7.3],[99,7.6],[143,1.2],[163,1.2],[186,2.7],[228,0],[260,0]]},
  {name:'Summit Lake',length:475,points:[[0,0],[0,32],[12,57],[38,69],[62,60],[88,74],[112,69],[133,46],[123,20],[91,11],[80,-4],[94,-28],[84,-53],[58,-59],[44,-36],[20,-31],[3,-22],[0,-12]],
   heights:[[0,0],[30,0],[93,9.4],[132,8],[185,14.5],[210,14.7],[287,2.3],[312,2.2],[360,6.6],[436,0],[475,0]]},
  {name:'Glacier Pass',length:800,points:[[0,0],[0,36],[19,69],[52,78],[81,55],[107,65],[112,97],[148,113],[188,95],[211,58],[190,29],[150,24],[140,4],[167,-13],[192,-37],[166,-63],[121,-58],[98,-29],[73,-26],[59,-60],[30,-68],[4,-40],[0,-12]],
   heights:[[0,0],[29,0],[111,10],[149,7],[235,17],[267,15],[325,23],[357,23],[444,6],[490,5],[535,10],[582,4],[617,4],[677,11],[759,0],[800,0]]}
 ];
 function build(route,id){
  const {points,length,heights}=route,n=points.length,raw=[];
  let total=0;
  for(let i=0;i<=n*100;i++){
   const j=Math.floor(i/100),t=i/100-j;
   function cubic(k){
    const [a,b,c,d]=[-1,0,1,2].map(v=>points[(j+v+n)%n][k]);
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)));
   }
   const x=cubic(0),z=cubic(1);
   if(i)total+=hypot(x-raw[i-1].x,z-raw[i-1].z);
   raw.push({x,z,d:total});
  }
  const samples=[],scale=length/total,N=length*4;
  let j=0,k=1;
  for(let i=0;i<N;i++){
   const d=i/4,h=d/scale;
   while(raw[j+1].d<h)j++;
   const a=raw[j],b=raw[j+1],t=(h-a.d)/(b.d-a.d);
   while(d>heights[k][0])k++;
   const [from,base]=heights[k-1],[end,top]=heights[k];
   samples.push({x:scale*(a.x+t*(b.x-a.x)),z:scale*(a.z+t*(b.z-a.z)),y:base+(top-base)*ease((d-from)/(end-from))});
  }
  const get=i=>samples[(i+N)%N];
  samples.forEach((s,i)=>{
   const a=get(i-2),b=get(i+2),len=hypot(b.x-a.x,b.z-a.z);
   s.dx=(b.x-a.x)/len;s.dz=(b.z-a.z)/len;s.grade=b.y-a.y;
  });
  samples.forEach((s,i)=>{
   const a=get(i-6),b=get(i+6);
   s.bend=(a.dz*b.dx-a.dx*b.dz)/3;
  });
  function at(d,l=0){
   const f=((d%length+length)%length)*4,i=Math.floor(f),t=f-i;
   const a=get(i),b=get(i+1),mix=p=>a[p]+t*(b[p]-a[p]);
   const dx=mix('dx'),dz=mix('dz');
   return {x:mix('x')-dz*l,y:mix('y'),z:mix('z')+dx*l,dx,dz,grade:mix('grade'),bend:mix('bend')};
  }
  return {name:route.name,id,length,at,samples};
 }
 const courses=routes.map(build);
 const extra=build({name:'Penalty loop',length:52,points:Array.from({length:16},(_,i)=>[9*cos(TAU*i/16),9*sin(TAU*i/16)]),heights:[[0,0],[52,0]]},-1);
 const ringAt=extra.at;
 extra.at=(d,l)=>{const p=ringAt(d,l);p.x-=44;return p};
 const reloadDelay=.9,interval=1.25,entry=2.35,exit=1.15;
 function create(track=0,stops=3,rule='time',player=0){
  const laps=stops+1;
  return {course:courses[track],stops,laps,rule,player,lap:1,phase:'ready',timer:0,time:0,start:0,rows:[],misses:0,
   d:0,v:0,x:0,side:0,pulse:78,beat:0,stroke:0,effort:0,tuck:0,climb:0,energy:1,
   shots:[],plates:[false,false,false,false,false],aimX:-2.9,aimY:.45,focus:0,air:1,
   empty:false,cool:0,loaded:true,reload:0,rangeStart:0,mark:0,flash:0,lastHit:null,
   loops:0,checks:[],splits:[],notice:null};
 }
 function start(r){if(r.phase==='ready'){r.phase='ski';r.timer=0;r.v=2.1}}
 const path=r=>r.phase==='penalty'?extra:r.course;
 const time=r=>Math.round(r.time*100)/100+(r.rule==='time'?penalty*r.misses:0);
 const fatigue=r=>1-ease((r.energy-.03)/.41);
 const inScope=r=>r.phase==='shoot'||r.phase==='leave'||r.phase==='enter'&&r.timer>=entry-.24;
 function aim(r){
  const strain=clamp((r.pulse-95)/85,0,1),tired=fatigue(r);
  const scale=(.14+.67*strain+.46*tired)*(1-(.82-.24*tired)*r.focus);
  const beat=sin(r.beat*TAU),breath=sin(r.timer*2.8);
  return {x:r.aimX+scale*(.81*sin(r.timer*2.01)+.19*beat),
   y:r.aimY+scale*(.72*breath+.36*beat)};
 }
 function reload(r){
  if(r.phase!=='shoot'||r.loaded||r.reload>0)return false;
  r.reload=max(reloadDelay,r.cool);
  return true;
 }
 function fire(r){
  if(r.phase!=='shoot'||!r.loaded||r.cool>0)return null;
  const p=aim(r),hit=r.plates.findIndex((up,i)=>!up&&hypot(p.x-(i-2)*spacing,p.y)<=radius);
  r.lastHit=hit>=0;
  if(r.lastHit)r.plates[hit]=true;else r.misses++;
  r.shots.push({...p,hit});r.cool=interval;r.loaded=false;r.flash=.35;
  if(r.shots.length===5){
   r.loops=r.rule==='loop'?5-r.plates.filter(Boolean).length:0;
   r.phase='leave';r.timer=0;
  }
  return r.lastHit;
 }
 function rollOut(r){
  r.d=0;r.x=r.side=0;r.v=3.5;r.timer=0;r.effort=.4;r.climb=r.tuck=0;
  if(r.loops){r.phase='penalty';return}
  const row=r.rows.at(-1);
  row.extra=r.time-row.depart;
  r.lap++;r.phase='ski';r.start=r.time;r.shots=[];r.plates.fill(false);
 }
 function checkpoint(r){
  const next=r.checks.length-(r.lap-1)*5+1;
  if(next<=5&&r.d>=r.course.length*next/5)r.checks.push(time(r));
 }
 // Only publish gaps at a common checkpoint. Both players see the same split.
 function compare(a,b){
  const n=min(a.checks.length,b.checks.length);
  if(!n||n<=a.splits.length)return;
  for(const [r,op] of [[a,b],[b,a]]){
   const gap=Math.round((r.checks[n-1]-op.checks[n-1])*100)/100;
   r.splits.push(gap);r.notice={gap,n,until:r.time+3.2};
  }
 }
 function step(r,input={}){
  const phase=r.phase,course=path(r);
  if(phase==='done')return;
  r.timer+=dt;
  if(phase!=='ready')r.time+=dt;
  r.beat=(r.beat+dt*r.pulse/60)%1;
  r.cool=max(0,r.cool-dt);r.flash=max(0,r.flash-dt);
  if(r.reload>0){
   r.reload=max(0,r.reload-dt);
   if(r.reload<1e-8){r.loaded=true;r.reload=r.cool=0}
  }
  const approach=(key,target,rate)=>r[key]+=(target-r[key])*(1-exp(-rate*dt));
  if(phase==='ready')return;
  if(phase==='ski'||phase==='penalty'){
   const t=course.at(r.d),hill=t.grade,down=hill<-.055;
   const recover=!!input.rest,push=!!input.push&&!recover,tuck=down&&!recover;
   const tired=fatigue(r);
   // One reserve lasts through all laps. Sprinting while depleted is inefficient.
   const change=recover?.025:tuck?.012:push?-.025-.012*r.climb:.0065;
   r.energy=clamp(r.energy+change*dt,0,1);
   approach('effort',recover?0:push?1-.8*tired:.47-.16*tired,4.8);
   approach('climb',clamp((hill-.02)/.09,0,1),5);
   approach('tuck',tuck?1:0,5);
   approach('pulse',recover?99:tuck?116:push?186:144+60*max(hill,0),recover?.22:tuck?.10:.145);
   const steer=clamp(input.steer||0,-1,1);
   const slip=clamp(t.bend*r.v*r.v*.24,-2,2);
   approach('side',steer*4.6+slip-r.x*.72,6.4);
   r.x=clamp(r.x+r.side*dt,-3.28,3.28);
   const verge=clamp((abs(r.x)-2.45)/.8,0,1);
   const target=5.7+4.3*r.effort-.85*tired;
   const drive=(target-r.v)*.88+min(.95,r.climb*r.effort)-9.81*hill;
   const coast=-9.81*hill-.005*r.v*r.v;
   r.v=clamp(r.v+dt*((1-r.tuck)*drive+r.tuck*coast-verge*4.2-abs(steer)*.17),2.6,15.7);
   r.d=min(course.length,r.d+dt*r.v/(max(.78,1+r.x*t.bend)*hypot(1,hill)));
   r.stroke+=dt*(.64+.33*r.effort+.23*r.climb)*(1-r.tuck);
   if(phase==='ski')checkpoint(r);
   if(r.d>=course.length){
    if(phase==='penalty'){
     if(--r.loops)r.d=0;
     else rollOut(r);
     return;
    }
    r.timer=0;r.mark=r.x;r.v=0;
    if(r.lap===r.laps){
     r.phase='done';r.rows.push({ski:r.time-r.start,range:0,hits:null,extra:0});return;
    }
    r.phase='enter';r.rangeStart=r.time;r.loaded=true;r.cool=r.reload=0;
    r.shots=[];r.plates.fill(false);r.air=1;r.focus=0;r.empty=false;r.aimX=-2*spacing;r.aimY=.36;
   }
   return;
  }
  approach('pulse',90,.115);
  r.energy=min(1,r.energy+dt*.004);
  if(phase==='enter'){
   r.x=r.mark*(1-ease(r.timer/.68));
   if(r.timer>=entry){r.phase='shoot';r.timer=0}
  }else if(phase==='shoot'){
   if(!input.focus&&r.air>.34)r.empty=false;
   const steady=input.focus&&!r.empty;
   r.air=clamp(r.air+dt*(steady?-.38:.28),0,1);
   if(r.air<=0)r.empty=true;
   approach('focus',steady?1:0,10);
   const move=dt*(steady?2.65:4.65);
   r.aimX=clamp(r.aimX+move*(input.aimX||0),-4.15,4.15);
   r.aimY=clamp(r.aimY+move*(input.aimY||0),-1.95,1.95);
  }else if(phase==='leave'&&r.timer>=exit){
   r.rows.push({ski:r.rangeStart-r.start,range:r.time-r.rangeStart,hits:r.plates.filter(Boolean).length,depart:r.time,extra:0});
   rollOut(r);
  }
 }
 return {courses,create,step,start,fire,aim,time,dt,penalty,radius,spacing,clamp,ease,reload,interval,entry,exit,path,extra,compare,inScope,fatigue};
})();
if(typeof module!=='undefined')module.exports=Nordic;
