'use strict';
const PI=Math.PI, tau=2*PI, {sin,cos,exp,hypot,atan,atan2}=Math;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,k)=>a+(b-a)*k;
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const bell=(x,w)=>exp(-((x/w)**2));
const profiles=[
 {name:'Slalom',spacing:23.1,lineSpacing:15,turn:1.27,limit:100,drag:0.0062,carveLoss:0.24,jump:4.7,length:.88,color:0xff4931},
 {name:'Giant slalom',spacing:33,width:8.4,turn:1,limit:121,drag:.0051,jump:4.7,length:1,color:0x00afae},
 {name:'Downhill',spacing:136,width:10.5,turn:.9,limit:170,drag:.0024,jump:4.7,length:1.30,color:0xffac11}
];
const courses=[
 {name:'Hacksaw Ridge',type:1,len:1194,seed:123,roll:[.26,.66],
  center:u=>95*sin(tau*clamp(u*1194/1138))**3,
  grade:u=>(.295+.119*sin((1116-u*1194)*.022)+.05*sin((1116-u*1194)*.052))*(1-.5*smooth((u-.93)*28))+.23*bell(u-.968,.018)},
 {name:'Copper Basin',type:1,len:1350,seed:107,roll:[.37,.78],
  center:u=>-60*sin(3*PI*u)**3+47*sin(2*PI*u)**2,
  grade:u=>.325+.106*sin(5*PI*u)+.066*cos(16*PI*u)},
 {name:'Switchback',type:0,len:710,seed:33,lines:[7,24],roll:[.56],
  center:u=>42*sin(tau*u)**3-24*sin(2*tau*u)**3,
  grade:u=>.29+.092*sin(7*PI*u)+.12*bell(u-.58,.06)},
 {name:'Fox Hollow',type:0,len:824,seed:44,lines:[11,31],roll:[.24,.70],
  center:u=>31*sin(3*PI*u)**3+19*sin(5*PI*u)**3,
  grade:u=>.28+.13*cos(6*PI*u)+.084*sin(23*PI*u)},
 {name:'Icefall',type:2,multiple:2,len:2360,seed:55,roll:[.29,.68],
  center:u=>132*sin(tau*u)**3-46*sin(3*PI*u)**2,
  grade:u=>.36+.095*sin(7*PI*u)+.48*bell(u-.235,.058)+.45*bell(u-.63,.062)},
 {name:'Skyline Pass',type:2,multiple:2.5,len:2920,seed:66,roll:[.35,.76],
  center:u=>128*sin(3*PI*u)**3+83*sin(tau*u)**2,
  grade:u=>.39+.1*cos(11*PI*u)+.45*bell(u-.30,.054)+.51*bell(u-.71,.067)},
 {name:'Knife Edge',type:2,len:2490,seed:77,roll:[.171,.467,.762],
  center:u=>100*bell(u-.218,.063)-82*bell(u-.35,.055)+110*bell(u-.529,.058)
   -95*bell(u-.673,.067)+93*bell(u-.828,.05),
  grade:u=>.34+.068*sin(10*PI*u)+.85*bell(u-.184,.043)
   +.76*bell(u-.476,.041)+.94*bell(u-.782,.046)}
];
function makeTrack(id){
 const c=courses[id],ski=profiles[c.type],L=c.len;
 // Build a metre table once. Scale all three axes together to preserve slope angles.
 const xs=[],ys=[0],ds=[0];
 for(let i=0;i<=L;i++){
  const u=i/L;
  xs[i]=c.center(u);
  if(!i)continue;
  let grade=c.grade((i-.5)/L);
  for(const t of c.roll){
   // A gentle approach, a convex knuckle, then a steeper landing.
   const z=i-t*L,w=[4,6,11][c.type];
   grade+=.184*(bell(z-w,1.55*w)-bell(z+w,1.55*w));
  }
  grade*=1-.94*smooth((i-L+65)/47);
  ys.push(ys[i-1]-grade);
  ds.push(ds[i-1]+hypot(1,grade,xs[i]-xs[i-1]));
 }
 const scale=c.multiple?tracks[0].distance*c.multiple/ds[L]:1;
 const length=L*scale,distance=ds[L]*scale;
 function sample(arr,z){
  const i=clamp(z/scale,0,L-.000001),j=Math.floor(i);
  return scale*mix(arr[j],arr[j+1],i-j);
 }
 const center=z=>sample(xs,z),along=z=>sample(ds,z);
 function height(x,z){
  const side=Math.abs(x-center(z)),bank=smooth((side-10)/27);
  return sample(ys,z)+(z<0?-z*c.grade(0):z>length?-.5*(1-exp((length-z)/10)):0)
   +bank*(1.65+.8*sin(x*.29+z*.09))+smooth((side-34)/35)*(12+3*sin(x*.14-z*.08));
 }
 function atDistance(d){
  let lo=0,hi=length;
  for(let i=0;i<20;i++){let mid=(lo+hi)*.5;if(along(mid)<d)lo=mid;else hi=mid}
  return (lo+hi)/2;
 }
 const gates=[];
 for(let d=c.type===2?60:30;d<distance-24;){
  const i=gates.length,z=atDistance(d);
  const sign=(i%2?-1:1)*(id%2?-1:1);
  if(c.type===0&&c.lines.includes(i)){
   // Five poles on a straight line in plan view. Space them by distance on the snow.
   const end=atDistance(d+4*ski.lineSpacing);
   for(let j=0;j<5;j++){
    const at=atDistance(d+j*ski.lineSpacing),pass=j%2?-sign:sign;
    const poleX=mix(center(z),center(end),(at-z)/(end-z));
    gates.push({z:at,x:poleX+pass*1.05,poleX,pass,combo:true,lineIndex:j+1});
   }
   d+=4*ski.lineSpacing+ski.spacing;
   continue;
  }
  const offset=c.type===2?2.25:c.type===0?3.08:4.95;
  const tangent=(center(z+1)-center(z-1))*.5;
  const x=center(z)+sign*offset;
  if(c.type===0){
   // The gate is open on the indicated side. x is the suggested racing line.
   gates.push({z,x,poleX:x-sign*1.9*hypot(1,tangent),pass:sign,combo:false});
   d+=ski.spacing;
  }else{
   gates.push({z,x,width:ski.width*hypot(1,tangent),combo:false});
   d+=ski.spacing*(1+.113*sin(i*1.93+c.seed));
  }
 }
 return {...c,id,ski,center,height,along,atDistance,length,distance,gates,drop:-ys[L]*scale,
  splits:Array.from({length:5},(_,i)=>atDistance(distance*(i+1)/6))};
}
const tracks=[];
courses.forEach((_,i)=>tracks.push(makeTrack(i)));
const zeroInput={steer:0,brake:false,tuck:false,sharp:false,look:0,tilt:0};
function clearsGate(g,x){
 return g.pass?(x-g.poleX)*g.pass>0:Math.abs(x-g.x)<=g.width*.5;
}
function racer(track,index,free){
 const z=free?-9:0;
 return {index,x:track.center(z),y:track.height(track.center(z),z),z,a:0,yaw:0,tilt:0,
  speed:0,peak:0,turn:0,lean:0,slip:0,tuck:0,edge:0,brake:0,sharp:0,stroke:0,stop:false,side:1,
  air:0,vy:0,started:!free,clock:0,finish:null,dq:false,next:0,miss:0,splits:[],notice:null,
  trail:[],landed:0,free};
}
const elapsed=r=>r.clock+2*r.miss;
function advance(r,c,k,dt,strict){
 const {height:h,center, ski}=c,oldX=r.x,oldZ=r.z;
 if(r.finish!==null){
  r.speed=Math.max(0,r.speed-dt*(6+r.speed*.31));
  r.a*=exp(-dt*4);r.yaw*=exp(-dt*4);
  r.z+=dt*r.speed;r.x=mix(r.x,center(r.z),1-exp(-dt*.65));r.y=h(r.x,r.z);
  r.tuck*=exp(-dt*6);r.lean*=exp(-dt*6);r.air=0;r.brake=1;
  return;
 }
 if(r.dq)return;
 r.stroke=Math.max(0,r.stroke-dt);
 if(k.stop&&r.started){r.stop=true;r.side=r.turn<0?-1:1;r.stroke=0}
 if(k.push&&!r.stroke&&!r.air&&(!r.stop||!r.speed)){
  r.started=true;r.stop=false;r.stroke=.69;r.speed=Math.min(ski.limit/3.6,r.speed+3.4);
 }
 if(!r.started)return;
 const jump=k.jump&&!r.stop&&!r.air&&r.speed>.1;
 const steer=clamp(k.steer,-1,1),ground=!r.air&&!jump;
 const step=(v,target,rate)=>mix(v,target,1-exp(-dt*rate));
 r.brake=step(r.brake,+!!(k.brake&&!r.stop),11);
 r.tuck=step(r.tuck,+!!(k.tuck&&!k.brake&&!r.stop),9);
 r.edge=clamp(r.edge+dt*(r.stop&&ground?3.8:-4.8));
 r.sharp=step(r.sharp,k.sharp&&ground&&!r.stop?clamp(Math.abs(steer)*2):0,17);
 r.lean=step(r.lean,r.stop?0:steer,7);
 const powder=smooth((Math.abs(r.x-center(r.z))-10)/6);
 if(!r.stop&&ground){
  const rate=(1.65-.021*r.speed)*(1+1.36*r.sharp)*(1-.28*r.tuck)*ski.turn*(1-powder*(c.type===2?.53:.08));
  r.turn=step(r.turn,steer*rate,13+15*r.sharp);
  r.a=clamp(r.a+r.turn*dt,-1.47,1.47);
  const off=r.x-center(r.z);
  const edgeStart=mix(32,6,smooth((r.z-c.length+157)/121));
  if(Math.abs(off)>edgeStart){
   const tangent=atan((center(r.z+1)-center(r.z-1))*.5);
   r.a=step(r.a,tangent-Math.sign(off)*.59,6*smooth((Math.abs(off)-edgeStart)/(edgeStart*.45)));
  }
 }else r.turn=0;
 const dx=sin(r.a),dz=cos(r.a);
 const gx=(h(oldX-.65,oldZ)-h(oldX+.65,oldZ))/1.3;
 const gz=(h(oldX,oldZ-.65)-h(oldX,oldZ+.65))/1.3;
 const grade=gx*dx+gz*dz,ratio=1/hypot(1,grade);
 const grip=2.9+3*r.brake+12*r.edge+6*r.sharp;
 const drag=(.38+ski.drag*r.speed**2*(1-.54*r.tuck))*(1+powder*(c.type===2?2.5:.42));
 const loss=drag+r.brake*8.8+Math.abs(steer)*.4+powder*.6+r.sharp*r.speed*(ski.carveLoss??.42)+(16+.88*r.speed)*smooth(r.edge);
 if(ground){
  r.slip=step(r.slip,r.stop?0:9.81*(gx*dz-gz*dx)/((1+gx*gx+gz*gz)*grip),grip);
  r.speed=clamp(r.speed+dt*(9.81*grade*ratio-loss),0,ski.limit/3.6);
  if(r.stop&&r.speed<.08)r.speed=r.slip=0;
  r.vx=dx*r.speed*ratio+dz*r.slip;
  r.vz=dz*r.speed*ratio-dx*r.slip;
  r.vy=-gx*r.vx-gz*r.vz;
 }else if(jump){
  r.vx=dx*r.speed*ratio;r.vz=dz*r.speed*ratio;
  r.vy=-(gx*r.vx+gz*r.vz)+ski.jump*Math.sqrt(r.speed/20);
 }
 r.peak=Math.max(r.peak,r.speed);
 r.z+=r.vz*dt;
 // The finish corral narrows before the first grandstand.
 const width=mix(51,10.4,smooth((r.z-c.length+140)/109));
 r.x=clamp(oldX+r.vx*dt,center(r.z)-width,center(r.z)+width);
 const floor=h(r.x,r.z);
 // Compare a free trajectory with the surface. Sample ahead on contact to ignore tiny mesh steps.
 const airborne=!ground||r.speed>13&&r.y+r.vy*.10-.04905>h(oldX+r.vx*.1,oldZ+r.vz*.1)+.018;
 const flightY=r.y+(r.vy-4.905*dt)*dt;
 if(airborne&&flightY>floor-.002){
  r.y=flightY;r.air=Math.max(.00001,flightY-floor);r.vy-=9.81*dt;
 }else{
  if(!ground)r.landed=.22;
  r.y=floor;r.air=0;
 }
 r.landed=Math.max(0,r.landed-dt);
 r.yaw=step(r.yaw,r.a+k.look*1.18,5.7);r.tilt=step(r.tilt,k.tilt*.37,6);
 const stamp=z=>r.clock+dt*clamp((z-oldZ)/Math.max(.000001,r.z-oldZ));
 if(!r.free){
  while(r.next<c.gates.length&&r.z>=c.gates[r.next].z){
   const g=c.gates[r.next],at=mix(oldX,r.x,clamp((g.z-oldZ)/Math.max(.000001,r.z-oldZ)));
   const hit=clearsGate(g,at);
   r.next++;
   if(!hit){r.miss++;if(strict){r.dq=true;r.clock=stamp(g.z);return}}
   r.gateFlash={hit,until:r.clock+.86};
  }
  if(r.splits.length<5&&r.z>=c.splits[r.splits.length]){
   const z=c.splits[r.splits.length];
   r.splits.push(stamp(z)+2*r.miss);
  }
 }
 if(r.z>=c.length){
  r.clock=stamp(c.length);r.finish=elapsed(r);r.stop=false;r.edge=0;
 }else r.clock+=dt;
}
if(typeof module!=='undefined')module.exports={tracks,zeroInput,racer,advance,clearsGate};
