'use strict';
// Metres, radians and seconds. +Z runs downhill, +X is skier's left.
const PI=Math.PI,tau=2*PI,{sin,cos,exp,hypot,atan,atan2,abs,min,max}=Math;
const clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>clamp(t)**2*(3-2*clamp(t)),bell=(v,w)=>exp(-((v/w)**2));
const dt=1/120,gravity=9.81,knifeEdge=3098.4444167370334;
function glacier(){
 const N=7620;
 const features=[
  {name:'First Light',at:610,grade:1.32,run:138,lip:.165,kind:'Drop'},
  {name:'Timber Gap',at:1770,grade:1.46,run:152,lip:.12,kind:'Forest',side:1},
  {name:'Blue Mirror',at:3030,grade:1.52,run:70,lip:.115,kind:'Lake'},
  {name:'Sky Hook',at:4230,grade:1.41,run:158,lip:-.19,kind:'Kicker'},
  {name:'Raven Woods',at:5560,grade:1.57,run:166,lip:.15,kind:'Forest',side:-1},
  {name:'Last Horizon',at:6850,grade:1.68,run:184,lip:.06,kind:'Drop'}
 ];
 const y=[0],xs=[0],ds=[0],alt=[],route=[];
 for(let i=1;i<=N;i++){
  const z=i-.5;
  let slope=.425+.105*sin(z*.014)+.055*cos(z*.027),x=0;
  for(const [k,j] of features.entries()){
   const u=z-j.at;
   x+=(k%2?1:-1)*57*bell(u-647,174);
   if(u< -175||u>j.run+248)continue;
   // Flatten the run-in, then roll abruptly into a steep landing face.
   const lake=j.kind==='Lake',ramp=j.kind==='Kicker';
   slope=mix(slope,j.lip,smooth((u+(ramp?106:119))/(ramp?98:86)));
   slope=mix(slope,j.grade,smooth(u/(ramp?9:18)));
   slope=mix(slope,lake?0:.205,smooth((u-j.run)/(lake?24:80)));
   if(u>j.run+140)slope=mix(slope,.425+.105*sin(z*.014)+.055*cos(z*.027),smooth((u-j.run-140)/108));
  }
  slope*=1-smooth((z-N+151)/122);
  xs.push(x);y.push(y[i-1]-slope);ds.push(ds[i-1]+hypot(1,slope,.42*(x-xs[i-1])));
 }
 const s=3*knifeEdge/ds[N],length=N*s,half=128*s;
 const sample=(a,z)=>{let i=clamp(z/s,0,N-1e-7),q=Math.floor(i);return s*mix(a[q],a[q+1],i-q)};
 const center=z=>sample(xs,z),piste=z=>center(z)*.42,along=z=>sample(ds,z);
 const jumps=features.map((j,i)=>({...j,i,z:j.at*s,start:(j.at-446)*s}));
 const woods=jumps.filter(j=>j.side),lake=jumps[2];
 // The two side routes have independent, rounded grades. The blend is
 // entirely outside the trees and joins the main piste at both ends.
 for(let i=0;i<=N;i++){
  alt[i]=y[i];route[i]=0;
  for(const j of woods){
   const u=i-j.at;
   if(u< -350||u>425)continue;
   route[i]=j.side*84*smooth((u+332)/219)*(1-smooth((u-187)/238));
   let sum=0;
   for(let t=-170;t<=170;t+=2)sum+=y[i+t];
   alt[i]=mix(y[i],sum/171,smooth((u+223)/130)*(1-smooth((u-251)/123)));
  }
 }
 function height(x,z){
  const off=x-center(z),d=abs(off),side=sample(route,z);
  const trim=smooth((d/s-80)/49);
  let h=sample(y,z)-min(0,z)*.48;
  if(side&&off*side>0)h=mix(h,sample(alt,z),smooth((d/s-40)/36));
  return h+trim*(9+2*sin(x*.09+z*.04))+smooth((d/s-133)/64)*(48+14*sin(z*.038)+9*cos(x*.13));
 }
 function forest(x,z){
  return woods.find(j=>{const v=(z-j.z)/s;return v>=44&&v<=184&&abs(x-center(z))<39*s});
 }
 const bypass=z=>sample(route,z);
 return {s,length,half,distance:ds[N]*s,drop:-y[N]*s,center,piste,along,height,forest,bypass,jumps,woods,lake};
}

// A second, independent profile. Distances here are horizontal metres.
// Grade is positive downhill. The long landing faces span both natural
// takeoffs at 160 km/h and boosted takeoffs at 200 km/h.
function falconRidge(){
 const length=7760,half=148,s=1;
 const jumps=[
  {name:'Bell Tower',kind:'Village',z:570,big:true,lip:.24,side:1},
  {name:'Snow Roll',kind:'Ice pass',z:1840,lip:.54},
  {name:'Glasswater',kind:'Lake',z:2650,lip:.16},
  {name:'Sawtooth',kind:'Range',z:3710,big:true,lip:.27},
  {name:'Wind Shelf',kind:'Table',z:5020,lip:.19},
  {name:'Overdrive',kind:'Chute',z:5950,big:true,lip:.34,side:-1},
  {name:'Home Stretch',kind:'Waves',z:7190,lip:.43}
 ].map((j,i)=>({...j,i,start:j.z-(j.kind==='Waves'?560:465)}));
 const [village,roll,lake,range,shelf,fast,home]=jumps;
 // The pass uses the same cross sections for the rock faces, camera,
 // side-slip limits and ice vault. Positive X is left from the summit.
 function pass(z){
  const u=z-roll.z;
  if(z<roll.start||u>498)return null;
  const approach=smooth((u+452)/191),open=smooth((u-443)/55);
  const grow=smooth((u-33)/232),pinch=smooth((u-284)/144);
  const x=-51*smooth((u+423)/151)+131*smooth((u+272)/329)-80*smooth((u-57)/323);
  const width=mix(13.6+11.8*grow,1.65,pinch)+145*(1-approach)+32*open;
  const roof=mix(11+18*grow,3.25,pinch);
  const inside=u>=-92&&u<=443;
  return {u,x,width,roof,inside,approach,open,grow,pinch,
   shade:smooth((u+98)/23)*(1-smooth((u-433)/19))};
 }
 // Do not spawn lake practice in the throat of the preceding cavern.
 lake.start=roll.z+508;
 const archZ=village.z+186;
 const valleyLifts=[{z:length-211,side:1,chair:false},{z:length-88,side:-1,chair:true}];
 // Parallel glades turn into village lanes. Hold them straight across the
 // launch and landing, then converge tangent to the finish straight.
 function homeLanes(z){
  const t=z-home.z;
  if(t< -514||z>length-25)return [];
  const lanes=[];
  for(const side of [-1,1]){
   const bend=(1-smooth((t+179)/115))*(3.4*sin(t*.023+side)+1.8*cos(t*.041));
   const path=side*(53+bend)*(1-smooth((z-length+315)/286));
   lanes.push([path,6.8]);
   // Four diagonal links per side, alternating exits and entries.
   for(const [start,out] of [[-514,true],[-382,false],[-258,true],[-133,false]]){
    const u=(t-start)/124;
    if(u>=0&&u<=1)lanes.push([path*(out?smooth(u):1-smooth(u)),7.6]);
   }
  }
  return lanes;
 }
 function gladeDensity(z){
  const t=z-home.z;
  return smooth((t+536)/404)*(1-smooth((t-2)/33));
 }
 const lift={z:village.z+196,height:46};
 // Distances relative to the Wind Shelf lip. River ice stays flush with
 // the original centre line so the flight and ski speed are unchanged.
 function river(z){
  const t=z-shelf.z;
  if(t<36||t>550)return null;
  const depth=smooth((t-36)/49)*(1-smooth((t-466)/84));
  return {x:4.6*sin(t*.029)+2*sin(t*.047),radius:17.5+2.5*cos(t*.063),depth};
 }
 function woodsDensity(z){
  const t=z-shelf.z;
  return smooth((t+530)/388)*(1-smooth((t-485)/88));
 }
 function rangeHeight(x,z){
  const u=z-range.z;
  if(u<46||u>491)return 0;
  const d=abs(x);
  // Preserve the opening saddle. The two lower ridges peel away
  // from the shortest landing lines, continuing on the flanks.
  const peak=(at,width,skew)=>max(0,1-abs(u-at-skew)/width)**1.39;
  const a=peak(119,60,8*sin(x*.078))*(120+min(d,180)*.24+20*sin(x*.106)+8*sin(x*.32));
  const b=peak(223,90,17*sin(x*.056))*(57+min(d,155)*.36+10*sin(x*.156));
  const c=peak(357,102,28*cos(x*.048))*(47+min(d,157)*.23+15*sin(x*.094));
  const gap=1-smooth((x+120)/23)*(1-smooth((x+92)/42));
  const channel=smooth((d-16)/53);
  return max(0,a,b*mix(1,channel,smooth((u-229)/67)),c*channel)*gap*
    (1-smooth((d-173)/103))*smooth((u-46)/20)*(1-smooth((u-452)/39));
 }
 const base=z=>.626+.105*cos(z*.011)+.063*sin(z*.017);
 const ys=[0],ds=[0],xs=[0];
 const center=z=>sample(xs,z),piste=z=>pass(z)?.x??center(z)*.42,along=z=>sample(ds,z);
 function sample(a,z){
  const t=clamp(z,0,length-1e-6),i=Math.floor(t);
  return mix(a[i],a[i+1],t-i);
 }
 for(let i=1;i<=length;i++){
  const z=i-.5;
  let grade=mix(1.86,base(z),smooth((z-216)/140));
  for(const j of jumps){
   const u=z-j.z;
   if(u< -165||u>885)continue;
   if(!j.big&&u>421)continue;
   grade=mix(grade,j.lip,smooth((u+165)/135));
   if(u<0)continue;
   const blend=(g,at,w)=>{grade=mix(grade,g,smooth((u-at)/w))};
   if(j.big){
    if(j===village){
     blend(2.17,0,16);blend(.23,82,22);
     blend(1.06,195,85);
    }else{
     blend(j===range?2.06:1.88,0,14);
     blend(j===range?.78:.94,85,64);
    }
    blend(j===fast?1.45:1.39,238,305);
    blend(base(z),730,155);
   }else if(j===lake){
    blend(.89,0,17);blend(0,64,26);blend(base(z),212,185);
   }else if(j===roll){
    blend(.88,0,54);blend(.54,146,80);blend(.73,242,68);blend(base(z),351,70);
   }else if(j.kind==='Table'){
    blend(.48,0,9);blend(.32,40,23);blend(.51,64,56);blend(base(z),172,185);
   }else{
    blend(.70,0,11);blend(.49,34,24);blend(.72,145,24);blend(.435,193,34);
    blend(base(z),254,140);
   }
  }
  grade*=1-smooth((z-length+198)/142);
  const x=46*bell(z-1430,156)-54*bell(z-2220,140)+40*bell(z-3220,125)-42*bell(z-4630,140)+43*bell(z-5400,108);
  ys.push(ys[i-1]-grade);xs.push(x);
  const px=pass(i)?.x??x*.42,prevX=pass(i-1)?.x??xs[i-1]*.42;
  ds.push(ds[i-1]+hypot(1,grade,px-prevX));
 }
 function bypass(z){
  const u=z-village.z,v=z-fast.z;
  if(u<520)return 85*smooth((u+360)/207)-165*smooth((u-60)/163)+80*smooth((u-223)/210);
  return -88*smooth((v+398)/225)*(1-smooth((v-550)/235));
 }
 // Use separate elevations for the diagonal approach road and speed chute.
 // Cubic joins keep both ends tangent to the surrounding snow.
 function bridge(z,left,right,a,b){
  const t=clamp((z-left)/(right-left));
  return mix(ys[left],ys[right],smooth(t))-(right-left)*t*(1-t)*(a*(1-t)-b*t);
 }
 function height(x,z){
  let h=sample(ys,z)-min(z,0)*1.86;
  const u=z-village.z,v=z-fast.z;
  if(u> -158&&u<115&&x>35){
   const alt=bridge(z,village.z-158,village.z+115,base(village.z-158),.23);
   h=mix(h,alt,smooth((x-35)/36));
  }
  if(v> -321&&v<612&&x< -36){
   const alt=bridge(z,fast.z-321,fast.z+612,base(fast.z-321),1.45);
   h=mix(h,alt,smooth((-x-36)/38));
  }
  const p=pass(z);
  if(p){
   const wall=abs(x-p.x)-p.width;
   const ridge=92+34*cos(z*.037+x*.016)+24*sin(x*.071-z*.021)+9*cos(x*.19+z*.14);
   h+=p.approach*(1-p.open)*smooth(wall/48)*(1-smooth((wall-68)/130))*ridge;
  }
  h+=rangeHeight(x,z);
  const bed=river(z);
  if(bed)h+=bed.depth*4.15*smooth((abs(x-bed.x)-bed.radius)/5.3);
  const d=abs(x-center(z))*(p?1-p.approach*(1-p.open):1);
  return h+smooth((d-107)/42)*(11+sin(x*.11-z*.053)*3)+smooth((d-150)/69)*(54+13*cos(z*.048));
 }
 function limit(x,z,qualified=false){
  const u=z-fast.z;
  // Once the skier has ridden the orange chute, keep the allowance
  // through the merge. The last orange dashes are at about +755 m.
  const lane=qualified?1:smooth((-x-47)/29);
  return 200+60*lane*smooth((u+188)/90)*(1-smooth((u-814)/164));
 }
 return {falcon:true,s,length,half,distance:ds[length],drop:-ys[length],center,piste,along,height,
  forest:()=>false,bypass,jumps,woods:[],lake,range,village,fast,limit,river,lift,woodsDensity,shelf,rangeHeight,roll,pass,home,homeLanes,gladeDensity,archZ,valleyLifts};
}
const skyfall=glacier(),falcon=falconRidge();
const hill=typeof location!=='undefined'&&new URLSearchParams(location.search).get('mountain')!=='skyfall'?falcon:skyfall;

function onRiver(c,x,z){
 const bed=c.river?.(z);
 return !!bed&&bed.depth>.02&&abs(x-bed.x)<bed.radius;
}
function onLake(c,x,z){
 const v=(z-c.lake.z)/c.s;
 if(v<90||v>210)return 0;
 const d=hypot((x+10*sin(z*.052))/75,(v-151)/56)+.067*sin(x*.12+z*.08)+.035*sin(x*.24-z*.14);
 return 1-smooth((d-.93)/.067);
}
// Probe the actual forward path, including ridges, instead of using a
// fixed altitude. A descending landing face can stay below us for seconds.
function timeToSnow(r){
 const c=r.course;
 for(let n=1;n<=66;n++){
  const t=n/30,z=r.z+t*r.vz,m=c.center(z);
  const x=clamp(r.x+t*r.vx,m-c.half,m+c.half);
  if(r.y+r.vy*t-gravity*t*t*.5<=c.height(x,z)+.06)return t;
 }
 return 2.25;
}
function aerial(r,k){
 const f=r.flight,j=f.feature;
 if(!j||(r.course.falcon&&!j.big)||f.height<2.4)return;
 if(f.eligible===undefined){
  const lipX=mix(f.x,r.x,clamp((j.z-f.z)/max(.001,r.z-f.z)));
  f.eligible=abs(lipX)<32&&f.z>=j.z-65&&f.z<=j.z+8;
 }
 if(!f.eligible)return;
 if(!f.nextScan||f.time>=f.nextScan){
  f.remaining=timeToSnow(r);f.nextScan=f.time+.042;
 }else f.remaining-=dt;
 if(f.remaining<=.93)f.landing=true;
 const ready=!f.landing;
 const fade=smooth((f.remaining-.24)/.64);
 const blend=(v,to)=>mix(v,+!!to,1-exp(-dt*9));
 f.eagle=blend(f.eagle,ready&&k.eagle);
 f.daffy=blend(f.daffy,ready&&k.daffy);
 f.pose=fade;
 if(f.eagle>.45)f.didEagle=true;
 if(f.daffy>.45)f.didDaffy=true;
 // Start only complete rotations, and finish early if the ground comes up.
 if(ready&&k.flip&&!f.rotating&&f.remaining>1.62){f.rotating=true;f.phase=0}
 if(f.rotating){
  f.phase+=dt*max(1/1.18,(1-f.phase)/max(dt,f.remaining-.33));
  if(f.phase>=1||f.remaining<.31){f.rotating=false;f.phase=0;f.flips++}
 }
 f.flip=-tau*(f.phase-.055*sin(tau*f.phase));
 const steer=ready?clamp(k.steer||0,-1,1):0;
 f.bank=mix(f.bank,steer,1-exp(-dt*6))*fade;
 if(ready&&abs(r.x-r.course.center(r.z))<r.course.half-6){
  f.drift=mix(f.drift,steer*4.2,1-exp(-dt*2.1));
  r.vx=f.launchX+f.drift;
 }
}
function skier(start=0,course=hill){
 const hill=course;
 const z=start?hill.jumps[start-1].start:0,x=0;
 return {course,index:0,start,x,z,y:hill.height(x,z),a:0,yaw:0,tilt:0,
  speed:0,peak:0,turn:0,lean:0,slip:0,tuck:0,edge:0,brake:0,sharp:0,stroke:0,stop:false,sliding:false,side:1,
  air:0,vy:0,vx:0,vz:0,clock:0,finished:false,trail:[],landed:0,flight:null,latest:null,log:[],
  next:start?start-1:0,trees:false,attempt:0,started:false,overdrive:false,cracks:[],breakup:null};
}
function advance(r,k){
 if(!r.started&&!k.push)return;
 const hill=r.course;
 const {height:h,center,half}=hill,x=r.x,z=r.z;
 const step=(v,target,rate)=>mix(v,target,1-exp(-dt*rate));
 if(r.finished){
  r.speed=max(0,r.speed-dt*(7+r.speed*.38));r.a=step(r.a,0,4);
  r.z+=dt*r.speed;r.y=h(x,r.z);r.tuck=step(r.tuck,0,6);r.brake=1;r.yaw=step(r.yaw,0,5);r.lean=step(r.lean,0,5);return;
 }
 r.clock+=dt;r.stroke=max(0,r.stroke-dt);r.landed=max(0,r.landed-dt);
 const channel=hill.pass?.(z);
 const icePass=!!channel;
 const sliding=!!(icePass&&(k.slide||k.stop));
 if(sliding&&!r.sliding)r.side=r.turn<0?-1:1;
 r.sliding=sliding;
 if(icePass)r.stop=false;
 if(k.stop&&!icePass&&!r.air){r.stop=true;r.side=r.turn<0?-1:1;r.stroke=0}
 if(hill.fast&&z>=hill.fast.z+400&&z<=hill.fast.z+550&&abs(x-hill.bypass(z))<11&&!r.air)r.overdrive=true;
 const cap=(hill.limit?.(x,z,r.overdrive)??200)/3.6;
 if(k.push&&!r.stroke&&!r.air&&(!r.stop||!r.speed)){
  if(!r.started&&r.start)r.speed=34;
  r.started=true;r.stop=false;r.stroke=.69;r.speed=min(cap,r.speed+3.4);
 }
 const steer=clamp(k.steer||0,-1,1);
 const jump=k.jump&&!r.stop&&!sliding&&!(channel?.u>299&&channel.u<452)&&!r.air&&r.speed>1;
 const ground=!r.air&&!jump;
 r.brake=step(r.brake,+!!(k.brake&&!r.stop),11);
 r.tuck=step(r.tuck,+!!(k.tuck&&!sliding&&!k.brake&&!r.stop),9);
 r.edge=clamp(r.edge+dt*((r.stop||sliding)&&ground?3.8:-4.8));
 r.sharp=step(r.sharp,k.sharp&&ground&&!r.stop&&!sliding?clamp(abs(steer)*2):0,17);
 r.lean=step(r.lean,r.stop?0:steer,7);
 const off=x-center(z),edge=smooth((abs(off)/half-.78)/.22);
 if(!r.stop&&ground){
  const rate=(1.56-.016*r.speed)*(1+1.38*r.sharp)*(1-.28*r.tuck);
  r.turn=step(r.turn,steer*rate,13+15*r.sharp);
  r.a=clamp(r.a+r.turn*dt,-1.38,1.38);
  if(!channel&&edge)r.a=step(r.a,atan((center(z+1)-center(z-1))*.5)-Math.sign(off)*.67,8*edge);
 }else r.turn=0;
 if(channel){
  const {u,x:cx,width,pinch,approach,open}=channel;
  const tangent=atan(((hill.pass(z+1)?.x??0)-(hill.pass(z-1)?.x??0))*.5);
  const offset=x-cx,reach=max(.33,width-1.5);
  // Retain steering in the open chamber. The side walls turn the skis
  // back into the channel and the throat funnels them toward daylight.
  const wall=smooth((abs(offset)/reach-.34)/.66);
  const guide=atan(-offset/max(12,reach*1.5));
  const align=pinch*(1-smooth((u-444)/49));
  const nudge=approach*max(wall,align,sliding?.24:0)*(1-open);
  r.a=step(r.a,tangent+guide,nudge*(5+align*11));
  r.a=clamp(r.a,tangent-1.05,tangent+1.05);
 }
 const dx=sin(r.a),dz=cos(r.a);
 const gx=(h(x-.65,z)-h(x+.65,z))/1.3,gz=(h(x,z-.65)-h(x,z+.65))/1.3;
 const grade=gx*dx+gz*dz,ratio=1/hypot(1,grade);
 const grip=2.9+3*r.brake+12*r.edge+6*r.sharp;
 r.trees=!!hill.forest(x,z)&&r.air<10;
 if(ground){
  const road=hill.village&&z>hill.village.z-300&&z<hill.village.z+260&&(x>40||(z>hill.village.z+60&&abs(x-hill.bypass(z))<23));
  // Additional resistance only near the regular limit. The speed
  // chute keeps its own cap and drag, independent of this tuning.
  const nearTop=clamp((r.speed*3.6-198)/2);
  const wind=nearTop**2*5.5*(1-smooth((cap*3.6-200)/12));
  const drag=wind+(road?max(0,r.speed-30)*0.94:0)+.35+.00194*r.speed**2*(1-(.58+(hill.falcon?.20:.08)*(1-smooth((grade-.2)/.23)))*r.tuck);
  const edgeLoss=r.stop?16+.88*r.speed:max(0,r.speed-16)*.93;
  const loss=wind+(drag-wind)*(icePass?.54:1)+r.brake*(icePass?2:9.8)+abs(steer)*.4+r.sharp*r.speed*.30+edgeLoss*smooth(r.edge)
   +(r.trees?max(0,r.speed-9)*1.4:0);
  r.slip=step(r.slip,r.stop?0:gravity*(gx*dz-gz*dx)/((1+gx*gx+gz*gz)*grip),grip);
  r.speed=clamp(r.speed+dt*(gravity*grade*ratio-loss),0,cap);
  if(r.stop&&r.speed<.08)r.speed=r.slip=0;
  r.vx=dx*r.speed*ratio+dz*r.slip;
  r.vz=max(0,dz*r.speed*ratio-dx*r.slip);
  r.vy=-gx*r.vx-gz*r.vz;
 }else if(jump){
  r.vx=dx*r.speed*ratio;r.vz=dz*r.speed*ratio;
  r.vy=-gx*r.vx-gz*r.vz+5.5*Math.sqrt(r.speed/20);
 }
 r.peak=max(r.peak,r.speed);
 r.z+=r.vz*dt;
 const mid=center(r.z),raw=x+r.vx*dt;
 r.x=clamp(raw,mid-half,mid+half);
 if(raw!==r.x){r.vx=0;r.a=-Math.sign(raw-mid)*.6}
 const nextPass=hill.pass?.(r.z);
 if(nextPass){
  const {x:cx,width,pinch,open}=nextPass;
  const clearance=min(width-.43,2.6+min(2,r.air*.48));
  const bound=max(.18,width-clearance);
  const side=Math.sign(r.x-cx);
  if(abs(r.x-cx)>bound){
   const correction=abs(r.x-cx)-bound;
   r.x=cx+side*bound;
   r.speed*=exp(-.009*min(.6,correction));
   r.vx=(r.x-x)/dt;
  }
  if(pinch>.98&&open>.03)r.a=step(r.a,0,10*(1-open));
 }
 const floor=h(r.x,r.z);
 const launch=ground&&r.speed>13&&r.y+r.vy*.10-.04905>h(x+r.vx*.1,z+r.vz*.1)+.018;
 // Apply a late tap before testing contact, even on the first shallow
 // frames of a natural launch. Only one impulse per flight.
 if(k.jump&&r.flight&&!r.flight.manual&&!r.flight.boosted&&r.flight.time<.14){
  r.flight.boosted=true;r.vy+=5.5*Math.sqrt(r.speed/20);
 }
 let flightY=r.y+(r.vy-4.905*dt)*dt;
 if(nextPass&&nextPass.u>=-115&&nextPass.u<=445){
  // Even an early manual pop must clear the descending tunnel roof.
  const headroom=max(0,nextPass.roof-3.15);
  if(flightY>floor+headroom){flightY=floor+headroom;r.vy=min(r.vy,(floor-r.y+r.air)/dt-2)}
 }
 if((!ground||launch)&&flightY>floor-.002){
  if(!r.flight)r.flight={x,z,height:0,time:0,distance:0,manual:!!jump,boosted:false,feature:null,
   launchX:r.vx,bank:0,drift:0,eagle:0,daffy:0,pose:0,phase:0,flip:0,flips:0};
  const f=r.flight;
  r.y=flightY;r.air=max(.00001,flightY-floor);r.vy-=gravity*dt;
  f.time+=dt;f.distance=hypot(r.x-f.x,r.z-f.z);f.height=max(f.height,r.air);
 }else{
  if(r.flight){
   const f=r.flight;
   if(f.time>.3&&onRiver(hill,r.x,r.z)){
    r.breakup={when:r.clock,x:r.x,z:r.z};f.ice=true;
   }
   if(f.time>.3&&onLake(hill,r.x,r.z)>.5){
    r.cracks.push({x:r.x,z:r.z,y:floor,when:r.clock});
    if(r.cracks.length>10)r.cracks.shift();
    f.ice=true;
   }
   if(f.time>.3){r.landed=.22;r.latest={...f,when:r.clock};r.log.push(r.latest)}
   r.flight=null;
  }
  r.y=floor;r.air=0;
 }
 const next=hill.jumps[r.next];
 if(next&&r.z>=next.z){
  r.attempt=next.i+1;r.next++;
  if(r.flight)r.flight.feature=next;
 }
 if(r.flight&&!r.flight.feature&&r.attempt&&abs(r.flight.z-hill.jumps[r.attempt-1].z)<20)r.flight.feature=hill.jumps[r.attempt-1];
 if(r.flight)aerial(r,k);
 r.yaw=step(r.yaw,r.a+(k.look||0)*1.18,5.7);r.tilt=step(r.tilt,(k.tilt||0)*.37,6);
 if(r.z>=hill.length){r.finished=true;r.stop=false;r.edge=0}
}
if(typeof module!=='undefined')module.exports={hill,skyfall,falcon,onLake,onRiver,skier,advance,dt,knifeEdge};