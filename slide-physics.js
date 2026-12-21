'use strict';
const Slide = (() => {
 const {sin,cos,PI,abs,sqrt,min,max}=Math, dt=1/120;
 const clamp=(n,a,b)=>max(a,min(b,n));
 const ease=x=>.5-.5*cos(PI*clamp(x,0,1));
 // Distance follows the ice in metres. Heading is in unwrapped degrees, right positive.
 // Each turn specifies entry, exit, exit heading, name and height of the outside lip.
 const flat=.58;
 const specs=[
  {id:'glacier.3',name:'Glacier Pass',dragScale:1,bobCap:41,length:2800,gallery:2274,
   bridges:[210,634,1082],turns:[
    [72,203,62,'The Balcony',2.2],[224,389,-72,'Fir Bend',3.6],
    [412,533,24,'The Cut',3.3],[556,646,-40,'Needle',3.4],
    [680,856,78,'Cathedral',4.2],[902,1088,-89,'Eagle’s Nest',4.9],
    [1132,1254,0,'Timberline',3.7],[1302,1614,360,'The Carousel',5.7],
    [1664,1755,413,'High Bridge',3.1],[1805,1888,344,'Left Hook',4.4],
    [1934,2018,413,'Right Hook',4.4],[2060,2181,348,'North Face',3],
    [2226,2332,290,'The Gallery',2.7],[2388,2560,446,'The Horseshoe',4.9],
    [2610,2700,367,'The Drop',4.4],[2734,2768,360,'Home Bend',1.7]
   ],grade:[[0,.042],[47,.065],[100,.16],[260,.105],[410,.19],[510,.085],
    [650,.165],[790,.104],[965,.134],[1100,.08],[1250,.126],[1390,.084],
    [1520,.17],[1600,.107],[1750,.114],[1910,.081],[2170,.12],
    [2360,.08],[2460,.118],[2550,.082],[2645,.15],[2715,.101],[2790,.044],[2835,-.13]]},
  {id:'whistler.3',name:'Whistler',dragScale:.44,bobCap:42.5,length:1450,gallery:700,
   // Appendix 2, Whistler Sliding Centre. The last column is the approximate
   // centreline radius (m). Entry, exit and heading are fitted to the track map.
   bridges:[118,267,432,813,989],turns:[
    [78,98,82,'Slingshot',2.4,10],
    [143,192,-64,'Fallaway',3.1,15],
    [202,281,-116,'Wedge',3.5,70],
    [308,391,76,'Turn 4',4.1,20],
    [409,456,56,'Turn 5',3.6,100],
    [466,559,-118,'Turn 6',3.9,25],
    [559,671,55,'Lueders Loop',4,30],
    [732,748,63,'Str8',2.6,70],
    [784,840,-12,'Lynx',3.4,33],
    [862,924,-98,'Lynx',3.8,32],
    [938,1039,42,'Shiver',4.3,33],
    [1062,1113,-17,'Gold Rush Trail',3.8,37],
    [1113,1150,5,'Holky’s 50/50',4.5,70],
    [1188,1248,-49,'Gold Rush Trail',3.9,33],
    [1248,1285,-9,'Gold Rush Trail',3.9,32],
    [1285,1420,171,'Thunderbird',5.2,32]
   ],grade:[[0,.042],[47,.065],[120,.108],[179,.102],[208,Math.atan(.20)],[253,Math.atan(.20)],
    [312,.102],[438,.118],[544,.084],[653,.113],[780,.076],[910,.095],
    [952,.162],[977,.055],[1006,.17],[1045,.047],[1082,.11],
    [1210,0.12348410],[1280,.119],[1377,.147],[1410,.076],[1425,-.044],[1450,-.106]]}
 ];
 function build(spec,index){
  const {length,id,name,bridges,dragScale,bobCap}=spec,end=length+200;
  const gallery=spec.gallery;
  const curves=spec.turns.map(([a,b,degrees,name,height,radius],i)=>({a,b,yaw:degrees*PI/180,name,height,radius,i}));
  const carousel=index?null:curves[7];
  for(const c of curves){
   c.from=curves[c.i-1]?.yaw||0;
   const span=c.b-c.a,turn=c.yaw-c.from;
   c.dir=Math.sign(turn);
   // The two cosine transitions together contribute one ramp of full curvature.
   // Solve for their length to preserve both the mapped exit and the apex radius.
   c.ramp=c.radius ? span-abs(turn)*c.radius : min(32,span*.23);
   if(c.ramp<=0||2*c.ramp>=span)throw Error('Invalid turn geometry: '+c.name);
  }
  const grade=[...spec.grade,[end,-.125]];
  const splits=Array.from({length:6},(_,i)=>length*(i+1)/6);
  function profile(d){
   let yaw=0,k=0,left=1.2,right=1.2;
   for(const c of curves){
    if(d<c.a-52)break;
    // Form the bank in advance and leave a run-out after the steering force ends.
    const amount=ease((d-c.a+52)/52)*ease((c.b+66-d)/58);
    const h=1.2+(c.height-1.2)*amount;
    if(c.dir>0)left=max(left,h);else right=max(right,h);
    if(d<c.a)continue;
    if(d>=c.b){yaw=c.yaw;continue}
    // Constant-radius middle, with cosine-eased curvature in and out.
    const span=c.b-c.a,u=d-c.a,r=c.ramp,m=min(u,span-u);
    const rate=(c.yaw-c.from)/(span-r);
    const area=m<r?(m-r*sin(PI*m/r)/PI)/2:m-r/2;
    k=rate*ease(m/r);
    yaw=u<span/2?c.from+rate*area:c.yaw-rate*area;
   }
   let pitch=grade[0][1];
   for(let i=1;i<grade.length;i++){
    const [s,y]=grade[i], [a,x]=grade[i-1];
    pitch=x+(y-x)*ease((d-a)/(s-a)); if(d<=s)break;
   }
   return {yaw,pitch,k,left,right};
  }
  const table=[];
  let x=0,y=0,z=0;
  for(let d=0;d<=end;d++){
   table.push({x,y,z,...profile(d)});
   const {yaw,pitch}=profile(d+.5);
   x-=sin(yaw)*cos(pitch);z+=cos(yaw)*cos(pitch);y-=sin(pitch);
  }
  function at(d){
   if(d<0)return {...table[0],y:-d*sin(.042),z:d*cos(.042)};
   const i=min(end-1,Math.floor(d)),a=table[i],b=table[i+1],f=clamp(d-i,0,1);
   const mix=k=>a[k]+(b[k]-a[k])*f;
   return {x:mix('x'),y:mix('y'),z:mix('z'),yaw:mix('yaw'),pitch:mix('pitch'),k:mix('k'),left:mix('left'),right:mix('right')};
  }
  return {index,id,name,dragScale,bobCap,length,end,at,splits,curves,carousel,gallery,bridges};
 }
 const courses=specs.map(build);
 // Two tangent circular arcs narrow the lower wall without lowering the rim.
 const knee=1.28;
 function bank(t,side){
  const h=side<0?t.left:t.right,angle=PI/2+.16*ease((h-3.5)/2);
  const radius=h*.70;
  const shoulder=flat+knee*radius;
  const upper=(h-radius*(1-cos(knee)))/(cos(knee)-cos(angle));
  return {radius,upper,shoulder,edge:shoulder+(angle-knee)*upper};
 }
 function surface(t,q){
  const side=q<0?-1:1,{radius,edge,shoulder,upper}=bank(t,side);
  const arc=clamp(abs(q),flat,edge);
  const a=(min(shoulder,arc)-flat)/radius,b=a+max(0,arc-shoulder)/upper;
  return {l:side*(min(flat,abs(q))+radius*sin(a)+upper*(sin(b)-sin(a))),
   h:radius*(1-cos(a))+upper*(cos(a)-cos(b)),roll:b*side};
 }
 const sports=[
  {name:'Bobsled',cap:41,push:10.87,steer:13,drag:.00042,skid:.21},
  {name:'Luge',cap:42.5,push:9.45,steer:15.6,drag:.00037,skid:.32},
  {name:'Skeleton',cap:39.5,push:10.28,steer:11.6,drag:.00046,skid:.19}
 ];
 // Store complete runs as integer hundredths. The start order follows the standings.
 function contest(){
  const order=[0,1],runs=[[],[]];
  function total(p){return runs[p].reduce((t,r)=>t+r.time,0)}
  function submit(r){
   const p=order[runs[0].length+runs[1].length];
   if(p===undefined||!Number.isInteger(r.finish)||r.splits.length!==6)throw Error('Incomplete or extra run');
   runs[p].push({time:r.finish,splits:r.splits.slice()});
   if(order.length===2&&runs[1].length)order.push(...(total(0)<total(1)?[1,0]:[0,1]));
  }
  function difference(i,time,best){
   const n=runs[0].length+runs[1].length,p=order[n];
   if(n===0)return best==null?null:time-best;
   if(n===1)return time-runs[0][0].splits[i];
   if(n===2)return time-runs[p][0].splits[i];
   return total(p)+time-runs[1-p][0].time-runs[1-p][1].splits[i];
  }
  return {order,runs,total,submit,difference};
 }
 function create(duo=false,discipline=0,course=api.course){
  const sport=sports[duo?0:discipline];
  const cap=sport===sports[0]?course.bobCap:sport.cap;
  return {duo,sport,course,cap,loadG:1,d:0,q:0,u:0,v:0,time:0,peak:0,phase:'ready',steer:0,lean:0,brake:0,
   pushSpeed:0,splits:[],hits:0,impact:0,scrub:0,cool:0,finish:null,elapsed:0,
   crew:[0,1].map(()=>({last:0,when:-1,steps:0,power:0,load:null,auto:false}))};
 }
 function load(r,i,auto=false){
  const c=r.crew[i];if(c.load!==null)return;
  c.load=r.time;c.auto=auto;
  const timing=clamp((r.d-32)/12,0,1);
  r.v*=1-(auto?.045:.055*(1-timing));
 }
 function step(r,input={}){
  if(r.phase==='stopped')return;
  const {at,end,splits}=r.course;
  const players=r.duo?2:1;
  if(r.phase==='ready'){
   if(!input.start&&!input.steps?.some(Boolean))return;
   r.phase='push'; r.v=2.4;
  }
  const t=at(r.d), before=r.d, s=surface(t,r.q);
  r.elapsed+=dt;
  if(r.phase==='push'){
   let force=0;
   for(let i=0;i<players;i++){
    const c=r.crew[i], foot=input.steps?.[i];
    if(c.load!==null)continue;
    if(foot && foot!==c.last){
     const gap=r.time-c.when,ideal=.335-r.v*.012;
     if(gap>.11){
      c.power=c.last===0?1:.23+.77*Math.exp(-(((gap-ideal)/.14)**2));
      c.when=r.time;c.last=foot;c.steps++;
     }
    }
    if(input.loads?.[i]&&r.d>=24)load(r,i);
    else if(r.d>=49)load(r,i,true);
    else force+=.36+1.28*c.power*clamp(1.55-(r.time-c.when)*3.25,0,1);
   }
   if(!r.duo){
    const a=r.crew[0],b=r.crew[1];
    b.steps=a.steps;b.last=-a.last;b.when=a.when;
    if(a.load!==null&&b.load===null&&r.time-a.load>=(r.sport===sports[0]?.29:0)){b.load=r.time;b.auto=a.auto}
   }
   r.v+=dt*(force/players+9.81*sin(t.pitch)-.075);
   r.v=min(r.sport.push,r.v);
   if(r.crew.every(c=>c.load!==null)){r.pushSpeed=r.v;r.phase='run'}
  }else{
   const done=r.phase==='braking';
   r.steer+=((done?0:input.steer||0)-r.steer)*dt*9;
   r.lean+=((done?0:input.lean||0)-r.lean)*dt*5;
   r.brake+=((done?1:input.brake||0)-r.brake)*dt*7;
   const g=9.81*cos(t.pitch);
   const outward=-r.v*r.v*t.k;
   r.loadG=Math.hypot(g,outward)/9.81;
   // Outward acceleration already scales with speed squared. Keep the same damping on steep ice.
   const lateral=outward*cos(s.roll)-g*sin(s.roll);
   const authority=clamp(.24+r.v/37,.3,1);
   // Steering has less leverage on steep ice. A runner can't push straight up a wall.
   const drive=authority*(r.steer*r.sport.steer+r.lean*5.4)*(.36+.64*cos(s.roll));
   r.u+=(lateral+drive-1.23*r.u)*dt;
   r.q+=r.u*dt;
   r.cool=max(0,r.cool-dt);r.impact*=.96;
   const nextT=at(r.d+r.v*dt/max(.82,1-s.l*t.k));
   const limit=bank(nextT,r.q).edge-.56;
   if(abs(r.q)>limit){
    r.q=Math.sign(r.q)*limit;
    if(!r.cool&&abs(r.u)>.58){
     r.hits++;r.impact=min(1,.23+abs(r.u)*.17);r.cool=.42;
     r.v*=1-.096*r.impact;
    }
    if(r.q*r.u>0)r.u*=-.27;
   }
   r.scrub=clamp((abs(r.q)-limit+.28)/.28,0,1);
   const dh=surface(nextT,r.q).h-s.h;
   const drag=.085+r.sport.drag*r.course.dragScale*r.v*r.v+authority*(r.sport.skid*r.steer*r.steer+
    .022*r.lean*r.lean+.006*r.u*r.u+4.15*r.scrub);
   const accel=9.81*sin(t.pitch)-drag-r.brake*(done?5.35:3.85);
   r.v=clamp(sqrt(max(0,r.v*r.v+2*r.v*accel*dt-19.62*dh)),done?0:4,r.cap);
   if(done&&(r.v<.65||r.d>=end-4)){r.phase='stopped';r.v=0}
  }
  r.d+=r.v*dt/max(.82,1-s.l*t.k);
  if(r.finish===null){
   r.peak=max(r.peak,r.v);
   const next=splits[r.splits.length];
   if(r.d>=next){
    const cs=Math.round(100*(r.time+dt*(next-before)/(r.d-before)));
    r.splits.push(cs);
    if(r.splits.length===6){r.finish=cs;r.phase='braking'}
   }
   r.time+=dt;
  }
 }
 function select(index){
  const course=courses[index]||courses[0];
  Object.assign(api,course,{course});
  return course;
 }
 const api={sports,contest,flat,bank,create,step,dt,clamp,surface,courses,select};
 select(0);
 return api;
})();
if(typeof module!=='undefined')module.exports=Slide;