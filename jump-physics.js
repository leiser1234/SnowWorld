'use strict';
const {sin,cos,abs,atan,hypot,exp,PI}=Math, tau=2*PI;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(a,b,t)=>a+(b-a)*t, smooth=t=>clamp(t)**2*(3-2*clamp(t));
const dt=1/120, startZ=-78;
function grade(z){
 if(z<0)return .70-.505*smooth((z+36)/30);
 return (.115+.60*smooth(z/38))*(1-smooth((z-104)/65));
}
// Use the same profile for snow meshes, contact, speed and distance lines.
const heights=[-3],distances=[0],ramp=[0];
for(let i=1;i<=3200;i++){
 const g=grade((i-.5)/10);
 heights.push(heights[i-1]-g/10);
 distances.push(distances[i-1]+hypot(1,g)/10);
 ramp.push(ramp[i-1]+grade((.5-i)/10)/10);
}
function sample(a,d){const p=clamp(d*10,0,a.length-1.001),i=Math.floor(p);return mix(a[i],a[i+1],p-i)}
const hill=z=>z<0?sample(ramp,-z):sample(heights,z), metres=z=>sample(distances,z);
function atMetres(m){
 let a=0,b=260;
 for(let i=0;i<18;i++){let z=(a+b)/2;if(metres(z)<m)a=z;else b=z}
 return (a+b)/2;
}
const levels=['Beginner','Intermediate','Expert'],winds=['Calm','Light wind','Gusty'];
// Profile numbers are the only seeds. Wind is a function of flight time, never wall time.
function weather(w,p,t){
 const scale=[0,.44,1][w],f=[0,.65,1][w],a=p*2.399,b=t*(.8+f*.54);
 const pulse=sin(b*2.46+a)**4;
 return {cross:scale*(1.5*sin(a)+2.1*sin(b+a)+1.05*sin(3*b-a)*pulse),
  head:scale*(1.35*cos(.8*b+a)+.8*sin(b*2.3+2*a)),
  gust:scale*(sin(b*3.3+a)*pulse+.48*cos(4.2*b+a))};
}
function jumper(level,wind,profile){
 return {level,wind,profile,phase:'beam',time:0,z:startZ,y:hill(startZ),x:0,v:0,vx:0,vy:0,
  roll:0,pitch:0,yaw:0,spin:0,nod:0,turn:0,tuck:0,flight:0,run:0,jumpAge:null,
  arms:[0,0,0,0],stress:0,flare:0,eta:10,tooSoon:0,panic:false,
  assisted:false,crash:false,distance:0,styleLoss:0,air:weather(wind,profile,0)};
}
function lipTime(r){return -r.z*hypot(1,grade(r.z))/Math.max(r.v,1)}
const extension=.18, jumpWindow=.38;
function depart(r){
 // Interpolate the lip crossing within the last step.
 const over=r.z*hypot(1,grade(-.001));
 const err=r.jumpAge===null?null:r.jumpAge-over/r.v-extension;
 if(err===null)r.offset=null;
 else if(err<=0)r.offset=r.v*err; // past the lip, along the takeoff tangent
 r.error=err;r.quality=err===null?0:exp(-((err/[.32,.23,.165][r.level])**2));
 r.launch=r.v;r.v=r.v*.982*(.955+.045*r.quality);r.vy=-.195*r.v+4.4*r.quality;
 r.pitch=err===null?-.17:clamp(-err*1.18,-.24,.24);
 r.roll=(1-r.quality)*.081*sin(r.profile*3+1);
 r.phase='air';r.z=0;r.y=0;
}
function takeoffLabel(r){
 if(r.offset==null)return 'No jump';
 const cm=Math.round(abs(r.offset)*100);
 if(!cm)return '0 cm';
 return (cm<100?cm+' cm':(cm/100).toFixed(2)+' m')+(r.offset>0?' early':' late');
}
function touch(r){
 const g=grade(r.z);
 r.impact=Math.max(0,-r.vy-g*r.v)/hypot(1,g);
 r.distance=Math.round(metres(r.z)*2)/2;r.y=hill(r.z);
 r.v=(r.v-r.vy*g)/hypot(1,g);
 // A fresh trigger tap, even just before contact, is enough to initiate a landing.
 r.crash=r.level!==0&&!r.assisted;
 if(!r.crash)r.flare=1;
 r.roll+=clamp(r.vx*.033,-.11,.11);
 r.styleLoss+=abs(r.roll)*(r.assisted?1.2:4)+abs(r.pitch)*2;
 r.phase='run';
}
function finishReaction(r,scores=[]){
 // Each score is nonnegative. After jump five, only player two can add points.
 const lead=scores.reduce((sum,points,i)=>sum+(i%2?-1:1)*Math.round(points*10),0);
 if(scores.length===5&&lead<=0)return 'head';
 if(r.crash)return 'fall';
 if(scores.length===6&&lead<0)return 'pumps';
 return r.points>=115?'pumps':r.points>=85?'salute':'head';
}
function score(r){
 const style=clamp(20-2.7*(1-r.quality)-r.styleLoss-Math.max(0,r.impact-6)*(r.assisted?.28:.45)-(r.panic?3:0),0,20);
 r.style=r.crash?0:Math.round(style*2)/2;
 r.points=Math.max(0,Math.round((60+1.8*(r.distance-120)+3*r.style)*10)/10);
 r.reaction=finishReaction(r);
}
function step(r,k){
 const lvl=r.level;
 if(r.phase==='beam'||r.phase==='done')return;
 r.time+=dt;
 const ease=(x,target,rate)=>mix(x,target,1-exp(-dt*rate));
 r.tuck=ease(r.tuck,+!!k.tuck,9);
 if(r.phase==='inrun'){
  if(k.jump&&r.jumpAge===null){
   if(lipTime(r)<=jumpWindow)r.jumpAge=0;
   else r.tooSoon=r.time+.66;
  }
  if(r.jumpAge!==null)r.jumpAge+=dt;
  const g=grade(r.z),ratio=1/hypot(1,g);
  r.v+=(9.81*g*ratio-.23-(.0022+.0038*(1-r.tuck))*r.v*r.v)*dt;
  // Measure where leg extension completes on the straight end of the ramp.
  if(r.jumpAge!==null&&r.jumpAge>=extension&&r.offset===undefined){
   r.offset=Math.max(0,-r.z/ratio-r.v*(dt-r.jumpAge+extension));
  }
  r.z+=dt*r.v*ratio;r.y=hill(r.z);
  if(r.z>=0)depart(r);
  return;
 }
 let shock=0;
 for(let i=0;i<4;i++){
  const target=k.arms?.[i]||0;
  shock+=Math.max(0,abs(target-r.arms[i])-1.1);
  r.arms[i]=ease(r.arms[i],target,12);
 }
 // Local arm coordinates are outward positive on each side and down positive.
 const [l,a,h,b]=r.arms,spread=(l+h)*.5,press=(a+b)*.5;
 if(r.phase==='air'){
  r.flight+=dt;
  const w=r.air=weather(r.wind,r.profile,r.flight);
  const closing=-r.vy-grade(r.z)*r.v;
  // Estimate contact at the future point on the curved slope, not at present elevation.
  if(r.flight>.25){
   let t=0;
   while(t<1.6&&r.y+r.vy*t-2.85*t*t>hill(r.z+r.v*t))t+=.025;
   r.eta=t;
  }
  if(k.jump)r.assisted=true;
  if((lvl===0||r.assisted)&&!r.flare&&closing>0&&r.eta<=(r.assisted?.56:.39))r.flare=.001;
  if(!r.flare){
   const jam=Math.min(hypot(l,a),hypot(h,b))>.94;
   r.stress=Math.max(0,r.stress+dt*((jam?1:-1.7)+shock*7));
   if(lvl&&r.stress>[99,2.35,1.65][lvl])r.panic=true;
  }else r.flare=clamp(r.flare+dt/(r.assisted?.29:.33));
  const force=[.55,.80,1][lvl],damp=[5.6,4.25,3.55][lvl],fly=1-r.flare;
  const diff=clamp(h,0)-clamp(l,0);
  const liftL=a*(1+.85*clamp(l)),liftR=b*(1+.85*clamp(h));
  r.spin+=dt*((force*(w.cross*.65+w.gust*1.35)+3.25*(liftL-liftR)-diff*.45)*fly
   -r.roll*(damp*2.2+15*r.flare)-r.spin*damp);
  r.nod+=dt*((force*(w.head*.83+w.gust)+6.7*press)*fly-r.pitch*(damp*2+14*r.flare)-r.nod*damp);
  r.turn+=dt*((force*w.cross*.39+2.45*diff)*fly-r.yaw*7-r.turn*4.1);
  r.roll=clamp(r.roll+dt*r.spin,-.57,.57);r.pitch=clamp(r.pitch+dt*r.nod,-.47,.47);
  r.yaw=clamp(r.yaw+dt*r.turn,-.32,.32);
  if(r.assisted&&r.flare){
   const settle=exp(-dt*8*r.flare);
   r.roll*=settle;r.pitch*=settle;r.yaw*=settle;
  }
  r.vx=ease(r.vx,6*r.yaw+3*r.roll+.24*w.cross,2.45);
  r.x+=dt*r.vx;
  const flaw=abs(r.roll)+abs(r.pitch)+abs(r.yaw);
  r.styleLoss+=dt*(1.35*flaw+.4*(1-r.tuck)+.1*abs(spread))*fly;
  // Neutral hands have some drag. A small inward trim is optimal.
  const drag=clamp((spread+.38)*1.85,0,1)+1.7*clamp(spread)+.52*abs(press)
   +1.45*(1-r.tuck)+1.6*flaw+(r.panic?2:0)+r.flare*2;
  const dynamic=((r.v+w.head)/26)**2;
  const lift=3.04*(dynamic+.86*(r.vy/26)**2)*clamp(1.08-drag*.113-(1-r.quality)*.14+.26*r.pitch,.22,1.08)
   *(r.panic?.22:1)*(1-.69*r.flare);
  r.v+=dt*((.23+.03*(-r.vy))-(.88+drag*.68)*dynamic);
  r.vy+=dt*(lift-9.81);r.y+=r.vy*dt;r.z+=r.v*dt;
  if(r.y<=hill(r.z))touch(r);
  return;
 }
 r.run+=dt;
 const g=grade(r.z),ratio=1/hypot(1,g);
 r.roll=ease(r.roll,0,r.assisted?10:6);
 if(r.points===undefined){
  r.styleLoss+=dt*abs(r.roll)*2;
  if(r.run>=.5)score(r);
 }
 r.v=Math.max(0,r.v+dt*(9.81*g*ratio-.006*r.v*r.v-.7-(r.crash?12.5:6.4*smooth((r.run-.65)/2))));
 r.z+=r.v*ratio*dt;r.y=hill(r.z);r.x+=dt*r.vx;r.vx*=exp(-dt*3);
 if(r.run>=(r.reaction==='pumps'?5.35:3.6)&&r.v<.2)r.phase='done';
}
if(typeof module!=='undefined')module.exports={jumper,step,lipTime,dt,weather,metres,atMetres,hill,takeoffLabel,finishReaction};
