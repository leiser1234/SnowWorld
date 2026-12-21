'use strict';
const Lake=(()=>{
 const {PI,sin,cos,atan2,hypot,exp,min,max,abs}=Math,dt=1/120;
 const clamp=(x,a,b)=>max(a,min(x,b));
 const ease=t=>.5-.5*cos(PI*clamp(t,0,1));
 const angle=x=>atan2(sin(x),cos(x));
 const modes=['Figure solo','Figure pairs','Hockey solo','Hockey partners','Skater vs skater','Skater vs goalie'];
 // Counterclockwise singles. Left foot is -1. All finish on a right back outside edge.
 const jumps=[
  {name:'Toe Loop',foot:1,edge:1,pick:true,air:.65,entry:'Right back outside · left pick'},
  {name:'Salchow',foot:-1,edge:-1,air:.70,entry:'Left back inside · swing right'},
  {name:'Loop',foot:1,edge:1,air:.73,entry:'Right back outside · crossed'},
  {name:'Flip',foot:-1,edge:-1,pick:true,air:.72,entry:'Left back inside · right pick'},
  {name:'Lutz',foot:-1,edge:1,pick:true,air:.76,entry:'Left back outside · counterturn'},
  {name:'Axel',foot:-1,edge:1,air:.88,entry:'Left forward outside · 1½ turns'}
 ];
 const spins=['Upright','Sit','Camel'];
 const goal=13.4,width=1.92;
 function player(i){
  return {i,x:0,z:0,vx:0,vz:0,y:0,dir:0,face:0,stride:0,speed:0,lean:0,
   backwards:false,back:0,arms:0,sit:0,pull:0,rate:0,shape:0,
   jump:0,spin:0,move:'',elapsed:0,done:0,held:0,poke:0,low:false,aim:0,manual:false,target:null,shot:null,save:"",glove:0,pad:0,crouch:0};
 }
 function game(mode=0){
  const g={mode,figure:mode<2,team:mode===3,duel:mode===4,goalie:mode===5,
   p:[player(0)],score:[0,0],attempt:1,clock:15,waiting:false,collect:false,over:false,event:'',last:'',time:0};
  if(mode===1||mode>=3)g.p.push(player(1));
  resetPlay(g);return g;
 }
 function resetPlay(g){
  g.p.forEach((p,i)=>{
   const side=i?1:-1;
   Object.assign(p,{x:g.goalie?(i?goal-.87:1):g.p.length===1?0:side*(g.team?2:4),z:g.team?side*3:0,
    vx:0,vz:0,dir:g.figure?.49:-side*PI/2,speed:0,held:0,poke:0,low:false,lean:0});
   p.face=p.dir;p.aim=p.dir;
  });
  g.clock=15;g.fired=false;g.event='';
  g.puck={x:0,z:0,y:.07,vx:0,vz:0,vy:0,owner:g.duel?-1:0,source:-1,lock:0,pass:false};
  if(!g.figure&&!g.duel)carry(g,g.p[0]);
 }
 function limit(o,rx,rz,rebound){
  const d=hypot(o.x/rx,o.z/rz);
  if(d<=1)return false;
  o.x/=d;o.z/=d;
  const nx=o.x/(rx*rx),nz=o.z/(rz*rz),k=max(0,o.vx*nx+o.vz*nz)/(nx*nx+nz*nz);
  o.vx-=(1+rebound)*k*nx;o.vz-=(1+rebound)*k*nz;return true;
 }
 function figure(p,u){
  if(!p.move){
   if(u.next&&!u.spin)p.jump=(p.jump+u.next+6)%6;
   if(u.type)p.spin=(p.spin+u.type+3)%3;
   if(u.reverse)p.backwards=!p.backwards;
   if(u.action){
    p.move='jump';p.elapsed=0;p.entry=p.dir;p.entryBack=p.back;
    if(p.speed<2){p.vx=sin(p.entry)*2.4;p.vz=cos(p.entry)*2.4}
   }else if(u.spin){p.move='spin';p.elapsed=0;p.rate=0}
  }
  if(p.move==='spin'&&u.spin){
   p.elapsed+=dt;
   p.shape=min(1,p.shape+dt/.32);
   p.arms+=(clamp(-(u.z||0),0,1)-p.arms)*(1-exp(-dt*9));
   const depth=clamp((p.spin===1?1:0)+(u.az||0),0,1);
   p.sit+=(depth-p.sit)*(1-exp(-dt*8));
   p.pull+=((u.pull?1:0)-p.pull)*(1-exp(-dt*(u.pull?7:4.5)));
   // Integrate the changing angular speed so shifting weight never jumps the pose.
   const rate=6.9/(1-.55*p.pull);
   p.rate+=(rate-p.rate)*(1-exp(-dt*9));
   p.face+=p.rate*dt;
   return;
  }
  if(p.move==='spin'){
   p.dir=p.face-p.back;p.move='';p.elapsed=0;p.rate=0;
  }
  p.shape=max(0,p.shape-dt/.28);
  if(!p.shape)p.arms=p.sit=p.pull=0;
  if(!p.move){
   // Travel stays relative to the lake even when the skater faces backwards.
   p.back+=clamp((p.backwards?PI:0)-p.back,-dt*9,dt*9);
   p.face=p.dir+p.back;return;
  }
  p.elapsed+=dt;
  const j=jumps[p.jump],t=p.elapsed,air=(t-.44)/j.air,q=clamp(air,0,1);
  const forward=p.jump===5,rot=forward?3*PI:2*PI;
  // Carve the takeoff arc on the selected foot. The Lutz holds its outside
  // edge against the direction of rotation. Carry horizontal speed in flight.
  if(t<.44){
   const turn=-j.edge*j.foot*dt*1.17;
   const vx=p.vx*cos(turn)+p.vz*sin(turn);
   p.vz=p.vz*cos(turn)-p.vx*sin(turn);p.vx=vx;
   p.entry+=turn;
  }
  const wind=p.jump===4?-.76:.29*j.edge;
  const start=p.entry+(forward?0:PI);
  p.face=p.entry+p.entryBack+(start-p.entry-p.entryBack)*ease(t/.37)+wind*sin(PI*clamp(t/.44,0,1));
  p.face+=rot*(.53*q+.47*ease(q));
  p.y=4*q*(1-q)*j.air*j.air*1.42;
  if(air>=1){
   p.move='landing';p.face=start+rot;
   if(t>.44+j.air+.49){p.move='';p.dir=p.entry;p.back=PI;p.done++;p.elapsed=0}
  }
 }
 function skate(g,p,u){
  const keeper=g.goalie&&p.i===1;
  const x=u.x||0,z=u.z||0,mag=min(1,hypot(x,z)),heading=atan2(x,z);
  if(g.figure&&(u.spin||p.move==='spin'))p.lean*=exp(-10*dt);
  else if(!p.move){
   if(mag>.04){
    const change=angle(heading-p.dir);
    p.dir+=clamp(change,-dt*6,dt*6);
    p.lean+=(clamp(change,-.65,.65)-p.lean)*dt*7;
   }else p.lean*=exp(-5*dt);
  }
  if(g.figure)figure(p,u);
  if(keeper){
   p.face=-PI/2;
   savePose(p,u);
  }
  let target=keeper?(p.low?2.7:5.2):g.figure?7.6:8.8;
  if(p.held)target*=.59;
  const glide=p.move==='jump'||p.move==='landing';
  const stop=p.move==='spin'||u.brake&&!keeper;
  const speed=mag*target;
  const k=1-exp(-dt*(glide?.24:stop?8:keeper?10:mag?3.4:.65));
  const push=glide||stop?0:speed;
  p.vx+=((keeper?x*target:sin(p.dir)*push)-p.vx)*k;
  p.vz+=((keeper?z*target:cos(p.dir)*push)-p.vz)*k;
  p.x+=p.vx*dt;p.z+=p.vz*dt;
  limit(p,16.6,12.8,.12);
  if(!g.figure)boundPlayer(g,p);
  p.speed=hypot(p.vx,p.vz);
  p.stride+=dt*(1+p.speed*1.28);
  p.poke=max(0,p.poke-dt);
 }
 // Only solid objects stop travel. The scorer handles the open front before
 // a loose puck reaches the mesh. Positions are expressed in each net's frame.
 const depth=1.14;
 function net(g,o,r,bounce=0){
  const side=o.x<0?-1:1;
  if(side<0&&!g.duel)return;
  const x=side*o.x-goal;
  if(x < -r||x>depth+r||abs(o.z)>width+r)return;
  let a=x-clamp(x,0,depth),b=o.z-clamp(o.z,-width,width);
  let d=hypot(a,b);
  if(d>=r)return;
  if(d<1e-7){
   // Even the fastest shot travels less than the net depth per tick.
   const edge=min(x,depth-x,width-abs(o.z));
   if(edge===x)a=-1;else if(edge===depth-x)a=1;else b=Math.sign(o.z);
   d=-edge;
  }else{a/=d;b/=d}
  a*=side;
  o.x+=a*(r-d);o.z+=b*(r-d);
  const vn=min(0,a*o.vx+b*o.vz)*(1+bounce);
  o.vx-=a*vn;o.vz-=b*vn;
 }
 function boundPlayer(g,p){
  if(g.goalie&&p.i===1){
   p.x=clamp(p.x,goal-2.65,goal-.46);p.z=clamp(p.z,-2.5,2.5);
  }
  net(g,p,.41);
 }
 // Distance along the stick before it would pass through a post, side or back.
 function clearance(g,p,dx,dz,r=.16){
  const s=p.x<0?-1:1;
  if(abs(p.x)<goal-2||s<0&&!g.duel)return Infinity;
  let lo=0,hi=Infinity;
  for(const [a,v,l,h] of [[s*p.x,s*dx,goal-r,goal+depth+r],[p.z,dz,-width-r,width+r]]){
   if(abs(v)<1e-6){if(a<l||a>h)return Infinity;continue}
   const u=(l-a)/v,w=(h-a)/v;
   lo=max(lo,min(u,w));hi=min(hi,max(u,w));
  }
  return hi>=lo?lo:Infinity;
 }
 function carry(g,p){
  const o=g.puck,dx=sin(p.aim),dz=cos(p.aim);
  const q=p.shot,draw=q&&!q.sent&&q.kind==='wrist'?.18*sin(PI*q.t/q.delay):0;
  const len=min(.91-draw,clearance(g,p,dx,dz));
  o.x=p.x+dx*len;o.z=p.z+dz*len;o.y=.07;
  o.vx=p.vx;o.vz=p.vz;o.vy=0;limit(o,17,13,0);
 }
 function savePose(p,u){
  // Right-stick diagonals are in the shooter's view. The keeper faces -X.
  const x=u.ax||0,z=u.az||0,side=Math.sign(x);
  const reach=abs(x)>.26&&hypot(x,z)>.38;
  const low=u.crouch||u.brake;
  p.save=low?'Crouch':!reach?'':z>0?(side<0?'Right pad':'Left pad'):(side<0?'Blocker':'Glove');
  const k=1-exp(-dt*18);
  p.pad+=((!low&&reach&&z>0?side:0)-p.pad)*k;
  p.glove+=((!low&&reach&&z<=0?side:0)-p.glove)*k;
  p.crouch+=(Number(!!low)-p.crouch)*k;
  p.low=!!low||abs(p.pad)>.3;
 }
 function stopped(k,o){
  const z=o.z-k.z,y=o.y;
  const drop=max(abs(k.pad),k.crouch);
  if(abs(z)<.43&&y<1.44-drop*.49)return true;
  if(y<.44){
   if(abs(z)<.51+.43*k.crouch+.16*abs(k.pad))return true;
   if(z*k.pad>0&&abs(z)<.5+1.04*abs(k.pad))return true;
  }
  return y>.58&&y<1.58&&z*k.glove>0&&abs(z)<.43+1.08*abs(k.glove);
 }
 const turn=(from,to,rate)=>from+angle(to-from)*(1-exp(-rate*dt));
 const sideOf=(g,p)=>g.duel&&p.i===1?-1:1;
 function lockNet(p,u){
  const ax=u.ax||0,az=u.az||0;
  p.target={type:'net',h:0,v:0,armed:hypot(ax,az)<.23,ax,az};
 }
 function lock(g,p,u){
  if(p.target){p.target=null;p.manual=true;p.heading=p.aim;return}
  const side=sideOf(g,p),dx=sin(p.aim),dz=cos(p.aim);
  const along=(goal*side-p.x)/dx;
  const m=g.team?g.p[1-p.i]:null;
  const partner=m&&(m.x-p.x)*dx+(m.z-p.z)*dz>0&&
   abs((m.x-p.x)*dz-(m.z-p.z)*dx)<1.15;
  const goalLock=along>0&&side*dx>0&&abs(p.z+along*dz)<width+.72;
  if(partner)p.target={type:'partner'};
  else if(goalLock)lockNet(p,u);
  else{
   // Anchor the indicated point to the ice as the shooter moves.
   const rx=17,rz=13,A=(dx/rx)**2+(dz/rz)**2,B=p.x*dx/rx**2+p.z*dz/rz**2;
   const C=(p.x/rx)**2+(p.z/rz)**2-1;
   const d=min(10,(-B+Math.sqrt(max(0,B*B-A*C)))/A);
   p.target={type:'ice',x:p.x+d*dx,z:p.z+d*dz};
  }
 }
 function targetPoint(g,p,lead=false){
  const t=p.target;
  if(t?.type==='partner'){
   const m=g.p[1-p.i],s=lead?min(.7,hypot(m.x-p.x,m.z-p.z)/16):0;
   return {x:m.x+m.vx*s,z:m.z+m.vz*s};
  }
  if(t?.type==='ice')return t;
  const side=sideOf(g,p);
  return {x:side*goal,z:side*(t?.h||0)*1.63,y:.74-(t?.v||0)*.56};
 }
 function aim(g,p,u){
  const x=u.ax||0,z=u.az||0,active=hypot(x,z)>.18;
  if(u.goalLock)lockNet(p,u);
  else if(u.lock)lock(g,p,u);
  const t=p.target;
  if(t?.type==='net'){
   if(!active||hypot(x-t.ax,z-t.az)>.35)t.armed=true;
   // A circular stick should still be able to reach all four corners.
   const k=1-exp(-dt*19);
   const stretch=t.armed?min(1,hypot(x,z))/max(.001,abs(x),abs(z)):0;
   t.h+=(x*stretch-t.h)*k;t.v+=(z*stretch-t.v)*k;
  }
  let heading;
  if(t){
   const spot=targetPoint(g,p);
   heading=atan2(spot.x-p.x,spot.z-p.z);
  }else if(active){
   p.manual=true;p.heading=heading=atan2(x,z);
  }else if(p.manual)heading=p.heading;
  else heading=atan2(sideOf(g,p)*goal-p.x,(u.corner||0)*1.58-p.z);
  p.aim=turn(p.aim,heading,22);
  p.face=turn(p.face,p.aim,24);
 }
 function windUp(g,p,kind){
  const charge=min(1,p.held/.72);
  const shot={kind,charge,t:0,delay:kind==='slap'?.145:kind==='pass'?.083:.117,sent:false};
  if(kind==='pass'&&p.target?.type!=='ice'){
   p.target={type:'partner'};
  }
  if(p.target)shot.point=targetPoint(g,p,true);
  shot.aim=shot.point?atan2(shot.point.x-p.x,shot.point.z-p.z):p.aim;
  p.shot=shot;p.held=0;
 }
 function release(g,p,q){
  const o=g.puck;
  const speed=q.kind==='pass'?16:q.kind==='slap'?21+10*q.charge:18;
  const a=q.point?atan2(q.point.x-o.x,q.point.z-o.z):q.aim;
  let vy=q.kind==='pass'?0:q.kind==='slap'?2.55+.75*q.charge:2.15;
  if(q.point?.y!==undefined){
   const d=hypot(q.point.x-o.x,q.point.z-o.z);
   const t=max(.065,-Math.log(1-.045*d/speed)/.045);
   vy=clamp((q.point.y-o.y)/t+4.905*(t-dt),0,10);
  }
  Object.assign(o,{vx:sin(a)*speed,vz:cos(a)*speed,vy,owner:-1,source:p.i,pass:q.kind==='pass',lock:.28});
  q.sent=true;p.target=null;p.manual=false;
  if(g.goalie)g.fired=true;
  g.last=q.kind;
 }
 function swing(g,p){
  const q=p.shot;
  q.t+=dt;
  if(!q.sent){
   if(g.puck.owner!==p.i){p.shot=null;return}
   p.aim=turn(p.aim,q.aim,38);p.face=turn(p.face,q.aim,32);
   carry(g,p);
   if(q.t>=q.delay)release(g,p,q);
  }else{
   const after=q.t-q.delay;
   if(after>.36&&p.speed>.4)p.face=turn(p.face,p.dir,6);
   if(after>.6)p.shot=null;
  }
 }
 function result(g,goalSide,label){
  if(g.waiting)return;
  if(g.goalie){
   g.score[goalSide===1?0:1]++;
   g.over=g.attempt>=5;
  }else if(goalSide){
   g.score[g.duel?(goalSide===1?0:1):0]++;
   g.over=g.duel&&max(...g.score)>=5;
  }
  g.waiting=true;g.lastGoal=!!goalSide;g.event=label;g.last=goalSide?'goal':'save';
  g.puck.owner=-1;g.puck.vx=g.puck.vz=g.puck.vy=0;
  g.p.forEach(p=>{p.target=null;p.held=0});
  if(g.over)g.event='Player '+(g.score[0]>g.score[1]?1:2)+' wins';
 }
 function reload(g){
  if(!g.waiting)return;
  if(g.over){g.score=[0,0];g.over=false;g.attempt=1}
  else if(g.goalie)g.attempt++;
  const [x,z]=[[0,0],[0,3],[0,-3],[-3,0],[3,0]].find(([x,z])=>g.p.every(p=>hypot(p.x-x,p.z-z)>1.42));
  Object.assign(g.puck,{x,z,y:.07,owner:-1,lock:0,pass:false,source:-1});
  g.clock=15;g.fired=false;g.waiting=false;g.event='';g.collect=true;g.last='drop';
 }
 function hockey(g,inputs){
  const o=g.puck;
  o.lock=max(0,o.lock-dt);
  for(const p of g.p){
   if(g.goalie&&p.i===1)continue;
   if(p.shot)swing(g,p);
   else if(o.owner!==p.i&&p.speed>.38)p.face=turn(p.face,p.dir,8);
  }
  if(g.waiting){
   if(inputs.some(u=>u?.reload))reload(g);
   return;
  }
  if(g.goalie&&!g.collect&&!g.fired&&(g.clock-=dt)<=0){result(g,0,'Time · Goalie point');return}
  for(const p of g.p){
   if(g.goalie&&p.i===1||p.shot)continue;
   const u=inputs[p.i]||{};
   if(o.owner===p.i){
    aim(g,p,u);carry(g,p);
    if(u.pass&&g.team)windUp(g,p,'pass');
    else if(u.action)windUp(g,p,p.target?.type==='partner'?'pass':'wrist');
    else if(u.slap)p.held=min(1,p.held+dt);
    else if(p.held)windUp(g,p,'slap');
   }else if(g.duel&&u.action&&!p.poke){
    p.poke=.52;
    const d=hypot(o.x-p.x,o.z-p.z);
    if(o.owner>=0&&o.lock<=0&&d<1.95&&(!d||clearance(g,p,(o.x-p.x)/d,(o.z-p.z)/d,0)>=d)){
     const other=g.p[o.owner];other.held=0;other.target=null;other.shot=null;
     o.owner=p.i;o.lock=.65;p.aim=p.face;carry(g,p);g.last='steal';
    }
   }
  }
  if(o.owner!==-1)return;
  const oldX=o.x,oldZ=o.z;
  o.x+=o.vx*dt;o.z+=o.vz*dt;o.y+=o.vy*dt;o.vy-=dt*9.81;
  if(o.y<.07){o.y=.07;o.vy=max(0,-o.vy*.17)}
  const drag=exp(-dt*(o.y>.071?.045:.52));o.vx*=drag;o.vz*=drag;
  if(g.goalie&&g.fired){
   const keeper=g.p[1];
   if(abs(o.x-keeper.x)<.43&&stopped(keeper,o)){result(g,0,'Save!');return}
  }
  const side=o.x<0?-1:1;
  if(side>0||g.duel){
   const front=side*oldX<goal&&o.vx*side>0;
   const crossing=front&&o.x*side>=goal;
   const z=crossing?oldZ+(o.z-oldZ)*(side*goal-oldX)/(o.x-oldX):o.z;
   const opening=abs(z)<width-.11&&o.y<1.4;
   if(crossing&&opening){
    o.x=side*(goal+.38);o.z=z;o.y=.07;
    result(g,side,g.duel?'P'+(side>0?1:2)+' scores!':'Goal!');return;
   }
   if(!(front&&opening)&&o.y<1.58)net(g,o,.14,.58);
  }
  const out=limit(o,17,13,.73);
  if(g.goalie&&g.fired&&(out||hypot(o.vx,o.vz)<.5||o.vx<0&&o.x<goal-1||o.vx>0&&o.x>goal+.22)){result(g,0,'Wide · Goalie point');return}
  if(out)o.pass=false;
  for(const p of g.p){
   if(g.goalie&&(g.fired||p.i===1)||o.y>.88||o.source===p.i&&(o.lock>0||o.pass&&!out&&hypot(o.vx,o.vz)>5))continue;
   const d=hypot(p.x-o.x,p.z-o.z);
   if(d<(o.pass?1.63:1.04)&&(!d||clearance(g,p,(o.x-p.x)/d,(o.z-p.z)/d,0)>=d)){
    o.owner=p.i;o.lock=.5;o.pass=false;g.collect=false;p.aim=p.face;
    p.shot=null;p.manual=false;p.target=null;carry(g,p);g.last='catch';break;
   }
  }
 }
 function step(g,inputs=[]){
  g.time+=dt;
  g.p.forEach((p,i)=>skate(g,p,inputs[i]||{}));
  if(g.p.length===2){
   const [a,b]=g.p,d=hypot(b.x-a.x,b.z-a.z);
   if(d<.91&&a.y<.35&&b.y<.35){
    const dx=(b.x-a.x)/(d||1)||(!d?1:0),dz=(b.z-a.z)/(d||1),k=.91-d;
    a.x-=dx*k*(g.goalie?1:.5);a.z-=dz*k*(g.goalie?1:.5);
    if(!g.goalie){b.x+=dx*k*.5;b.z+=dz*k*.5}
   }
  }
  for(const p of g.p){limit(p,16.6,12.8,.12);if(!g.figure)boundPlayer(g,p)}
  if(!g.figure)hockey(g,inputs);
 }
 return {game,step,dt,modes,jumps,spins,goal,width,targetPoint};
})();
if(typeof module!=='undefined')module.exports=Lake;
