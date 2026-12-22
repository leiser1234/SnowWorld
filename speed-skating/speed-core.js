'use strict';
// SnowWorld Speed Skating. Distances are metres, time is seconds.
// Like Biathlon, a skater travels along a closed arc-length table. The player
// chooses speed and a line across the ice. Nothing here can turn a skater
// around, knock one down or end a race.
const Speed=(()=>{
 const {sin,cos,PI,hypot,min,max,abs,exp,round,sqrt}=Math;
 const clamp=(x,a,b)=>max(a,min(x,b)),ease=t=>(1-cos(PI*clamp(t,0,1)))*.5;
 const dt=1/120,checks=5;

 // ---- Tuning. These are the numbers to change after a play test. ----
 const tune={
  base:8.5,power:4.9,cruise:.34,tired:.5,    // m/s: glide speed, sprint bonus, no-button effort
  drive:.52,glide:.2,                        // how fast speed rises when pushing, fades when gliding
  drain:.031,cruiseGain:.005,restGain:.033,  // stamina per second
  steer:3.3,grip:3.6,                        // sideways m/s at full stick, and how quickly it responds
  drift:.58,safe:9.8,help:.74,settle:.17,    // outward slide in bends above the safe speed
  edge:3.02,limit:3.58,snow:.6,             // soft snow starts, furthest line, slowdown
  draft:.42,draftSave:.34,                   // speed and stamina saved behind another skater
  long:1.36,wide:.94,bumpCost:.045           // body size for bumps, share of speed lost
 };

 // ---- Oval. Two straights joined by bends that tighten gradually. ----
 const length=400,radius=28,blend=12,half=length/2;
 const arc=PI*radius+blend,first=(half-arc)/2;       // d=0 is the middle of the home straight
 function curve(d){
  const s=((d%half)+half)%half-first;
  if(s<=0||s>=arc)return 0;
  return ease(min(s,arc-s)/blend)/radius;
 }
 const samples=[],N=length*4;
 {
  let x=0,z=0,a=0;const h=1/40;
  for(let i=0;i<N;i++){
   samples.push({x,y:0,z,dx:sin(a),dz:cos(a),grade:0,bend:curve(i/4)});
   for(let k=0;k<10;k++){
    const c=curve(i/4+(k+.5)*h);
    a+=c*h/2;x+=sin(a)*h;z+=cos(a)*h;a+=c*h/2;
   }
  }
  // Remove the last fraction of a millimetre so the loop closes exactly.
  samples.forEach((s,i)=>{s.x-=x*i/N;s.z-=z*i/N});
 }
 const get=i=>samples[((i%N)+N)%N];
 // Positive l is to the skater's right, which is the outside of every bend.
 function at(d,l=0){
  const f=((d%length+length)%length)*4,i=Math.floor(f),t=f-i,a=get(i),b=get(i+1),mix=p=>a[p]+t*(b[p]-a[p]);
  const dx=mix('dx'),dz=mix('dz');
  return {x:mix('x')-dz*l,y:0,z:mix('z')+dx*l,dx,dz,grade:0,bend:mix('bend')};
 }
 const course={name:'Alpine Oval',id:0,length,at,samples};

 // ---- Skaters ----
 const levels=[
  {name:'Easy',pace:9.45,kick:.4,swing:.25},
  {name:'Medium',pace:10.75,kick:.7,swing:.6},
  {name:'Hard',pace:11.75,kick:1.1,swing:1.05}
 ];
 function create(player,laps,x=0,bot=null){
  return {player,laps,bot,x,side:0,d:0,v:0,lap:1,phase:'ready',time:0,timer:0,finish:null,
   energy:1,effort:0,stroke:0,cross:0,lean:0,draft:0,glide:0,
   bump:0,wobble:0,cool:0,bumps:0,hit:0,edge:0,
   lapTimes:[],checks:[],splits:[],notice:null,peak:0};
 }
 // Line up abreast. Players start next to the inside so they are easy to see.
 function field(humans,laps,level=null){
  const spots=humans===2?[-.95,.95]:level===null?[0]:[-.8,.8,-2.4,2.4];
  return spots.map((x,i)=>create(i,laps,x,i<humans?null:{...levels[level],vary:[0,.02,-.17,.16][i],lane:[0,1.5,0,3][i]}));
 }
 function start(r){if(r.phase==='ready'){r.phase='race';r.timer=0;r.v=2}}
 const travelled=r=>(r.lap-1)*length+r.d;
 const fatigue=r=>1-ease((r.energy-.02)/.36);
 const time=r=>round((r.finish??r.time)*100)/100;
 // Signed gap along the ice, whichever lap each skater is on.
 const gap=(a,b)=>((a.d-b.d+length*1.5)%length)-length/2;

 function robot(r,all){
  const b=r.bot,left=r.laps*length-travelled(r),last=left<150;
  // Ease off as the tank empties so there is something left for the finish.
  let pace=b.pace+b.vary+(last?b.kick:-1.1*clamp((.34-r.energy)/.3,0,1)),blocked=false;
  // Longer races are skated like a good player: drive the straights, breathe in the bends.
  if(!last&&r.laps>1)pace+=at(r.d+3).bend>.004?-b.swing:b.swing;
  let line=at(r.d+7).bend>.004?-2.45+b.lane*.4:-1.7+b.lane*.55;
  for(const o of all){
   if(o===r||o.phase!=='race')continue;
   const ahead=gap(o,r);
   if(abs(ahead)<1.7){
    // Side by side: keep to your own side and leave room.
    const side=Math.sign(r.x-o.x)||1;
    if((line-o.x)*side<1.12)line=o.x+side*1.12;
    if(line<-2.95)blocked=true;
   }else if(ahead>0&&ahead<5.5&&abs(o.x-line)<1.05){
    if(pace>o.v+.12&&o.x<1.9)line=o.x+1.2;else blocked=ahead<2.6;
   }
  }
  line=clamp(line,-2.8,2.8);
  if(blocked)pace-=.55;
  const push=r.v<pace&&(r.energy>.06||last);
  return {steer:clamp((line-r.x)*1.05-r.side*.3,-1,1),push,rest:!push&&r.v>pace+.2};
 }

 function step(r,input={},all=[]){
  r.timer+=dt;
  if(r.phase==='ready')return;
  const approach=(key,target,rate)=>r[key]+=(target-r[key])*(1-exp(-rate*dt));
  const bend=at(r.d).bend,done=r.phase==='done';
  r.cool=max(0,r.cool-dt);r.hit=max(0,r.hit-dt);
  approach('bump',0,4.2);approach('wobble',0,3.4);
  if(done){
   // Coast on after the line, drifting out of everyone's way.
   approach('v',3.2,.3);approach('effort',0,2);approach('side',clamp(2.6-r.x,-1,1),2);
   r.x+=r.side*dt;r.d=(r.d+r.v*dt/max(.8,1+r.x*bend))%length;
   approach('lean',Math.atan(bend*r.v*r.v/9.81),5);approach('cross',0,4);approach('glide',1,2);
   r.stroke+=dt*.22;return;
  }
  r.time+=dt;
  const rest=!!input.rest,push=!!input.push&&!rest,steer=clamp(input.steer||0,-1,1),tired=fatigue(r);

  let shelter=0;
  for(const o of all){
   if(o===r||o.phase!=='race')continue;
   const g=gap(o,r);
   if(g>1&&g<7.5)shelter=max(shelter,(1-max(0,g-3)/4.5)*clamp((1.35-abs(o.x-r.x))/.6,0,1));
  }
  approach('draft',shelter,3);

  const change=rest?tune.restGain:push?-tune.drain*(1-tune.draftSave*r.draft):tune.cruiseGain;
  r.energy=clamp(r.energy+change*dt,0,1);
  approach('effort',rest?0:push?1-.48*tired:tune.cruise*(1-.35*tired),3.4);
  approach('glide',rest?1:0,3.2);

  // Bends only slide you outwards when you carry extra speed. With the stick
  // centred the skater leans for you and gives up part of the line.
  const turning=clamp(bend*radius,0,1);
  const slide=turning*max(0,r.v-tune.safe)*tune.drift*(1-tune.help*(1-abs(steer)));
  let want=steer*tune.steer+slide-r.x*tune.settle*(1-abs(steer));
  // Soft edges absorb sideways movement. They never bounce anyone back.
  r.edge=clamp((abs(r.x)-tune.edge)/(tune.limit-tune.edge),0,1);
  const outward=Math.sign(r.x);
  if(want*outward>0)want*=1-r.edge;
  approach('side',want,tune.grip+4*r.edge);
  r.x=clamp(r.x+r.side*dt,-tune.limit,tune.limit);
  if(abs(r.x)>=tune.limit&&r.side*outward>0)r.side=0;

  const target=tune.base+tune.power*r.effort-tune.tired*tired+tune.draft*r.draft;
  const rate=r.v<target?tune.drive:tune.glide+.12*tired;
  r.v=max(1.5,r.v+dt*((target-r.v)*rate-tune.snow*r.edge-abs(steer)*.05));
  r.peak=max(r.peak,r.v);
  approach('cross',turning*(rest?.25:1)*clamp((r.v-5)/3,0,1),4);
  approach('lean',Math.atan(bend*r.v*r.v/9.81)*.92-r.side*.05,5.5);
  r.stroke+=dt*(rest?.24:.40+.30*r.effort+.20*r.cross+(r.timer<3?.5*(1-r.timer/3):0));

  const before=r.d,move=r.v*dt/max(.8,1+r.x*bend);
  r.d+=move;
  const next=r.checks.length-(r.lap-1)*checks+1;
  if(next<=checks&&r.d>=length*next/checks)r.checks.push(r.time-dt*(r.d-length*next/checks)/move);
  if(r.d>=length){
   const cross=r.time-dt*(r.d-length)/move;
   r.lapTimes.push(cross-r.lapTimes.reduce((a,b)=>a+b,0));
   r.d-=length;
   if(r.lap===r.laps){r.finish=cross;r.time=cross;r.phase='done';r.timer=0}
   else r.lap++;
  }
 }

 // Shoulders and hips touch, both skaters give way, and the race carries on.
 // Sideways speed and lost pace are capped so a bump can never throw anyone.
 function contact(a,b){
  if(a.phase!=='race'||b.phase!=='race')return;
  const ds=gap(a,b),dx=a.x-b.x;
  if(abs(ds)>=tune.long||abs(dx)>=tune.wide)return;
  const reach=tune.wide*sqrt(1-(ds/tune.long)**2),overlap=reach-abs(dx);
  if(overlap<=0)return;
  const dir=dx?Math.sign(dx):a.player<b.player?-1:1;
  const beside=1-ease((abs(ds)/tune.long-.45)/.5);
  const closing=max(0,(b.side-a.side)*dir);
  const front=ds>=0?a:b,rear=ds>=0?b:a,run=max(0,rear.v-front.v);
  a.side=clamp(a.side+dir*(closing*.62*beside+overlap*22*dt),-2.4,2.4);
  b.side=clamp(b.side-dir*(closing*.62*beside+overlap*22*dt),-2.4,2.4);
  const part=min(overlap,1.7*dt)*(.25+.75*beside)/2;
  a.x=clamp(a.x+dir*part,-tune.limit,tune.limit);b.x=clamp(b.x-dir*part,-tune.limit,tune.limit);
  // From behind you settle onto the pace in front instead of running through.
  if(beside<.9){const k=(1-beside)*(1-exp(-14*dt));rear.v-=run*k*.8;front.v+=run*k*.2}
  const force=clamp((closing*beside)/2.6+run/3.2*(1-beside),0,1);
  if(force>.1&&!a.cool&&!b.cool){
   for(const [r,s] of [[a,dir],[b,-dir]]){
    r.bump=s*(.45+.55*force);r.wobble=.4+.6*force;r.cool=.55;r.hit=.5;r.bumps++;
    r.v*=1-tune.bumpCost*(.35+.65*force);
   }
  }
 }
 function advance(all,inputs=[]){
  all.forEach((r,i)=>step(r,r.bot?robot(r,all):inputs[i],all));
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)contact(all[i],all[j]);
 }
 // Only publish a gap once both skaters have crossed the same checkpoint.
 function compare(a,b){
  const n=min(a.checks.length,b.checks.length);
  if(!n||n<=a.splits.length)return;
  for(const [r,o] of [[a,b],[b,a]]){
   const g=round((r.checks[n-1]-o.checks[n-1])*100)/100;
   r.splits.push(g);r.notice={gap:g,n,until:r.time+3.2};
  }
 }
 const order=all=>[...all].sort((a,b)=>a.finish!==null||b.finish!==null?(a.finish??1e9)-(b.finish??1e9):travelled(b)-travelled(a));
 return {course,length,radius,checks,dt,tune,levels,create,field,start,step,advance,contact,compare,order,robot,travelled,time,fatigue,gap,clamp,ease};
})();
if(typeof module!=='undefined')module.exports=Speed;
