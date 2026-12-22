'use strict';
// World convention shared with Free Ski: +Z downhill, +X to the pilot's left.
// Arcade physics, metres and seconds. No thrust or powered recovery.
const {sin,cos,abs,min,max,hypot,atan,atan2,exp,PI}=Math,tau=2*PI,dt=1/120;
const clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>clamp(t)**2*(3-2*clamp(t)),bell=(x,s)=>exp(-((x/s)**2));
const ease=(a,b,k)=>mix(a,b,1-exp(-dt*k)),wrap=a=>atan2(sin(a),cos(a));
const summit=2340,goal=6550;
const canyonStages=[
 ['The Precipice',0],['The Needles',740],['Cathedral Arch',1680],
 ['Frozen Canyon',2540],['The Timberline',3920],['Mirror Lake',5030],['Zermatt',5700]
];
const canyonStarts=[['Summit',0],['Needles',580],['Cathedral',1580],['Canyon',2440],['Timberline',3800],['Approach',5470],['Canopy school',6270]];
const canyonMarkers=[[620,0,52],[1060,18,30],[1510,-20,29],[2120,0,45],[2660,52,36],
 [3070,-36,32],[3520,15,32],[4030,0,42],[4610,-62,36],[5200,0,58]];
const lineY=z=>summit-38-.335*z;
function centre(z){return 56*sin((z-2540)*.0065)*smooth((z-2260)/450)*(1-smooth((z-3580)/520))}
const ridgeStages=[['North summit',0],['The Cleaver',580],['White Spine',1560],['Eagle Saddle',2550],
 ['Drumlin Hills',3700],['Pine Meadows',4960],['Zermatt',5700]];
const ridgeStarts=ridgeStages.map(([s],i)=>[i&&i<5?s:canyonStarts[i][0],canyonStarts[i][1]]);
const ridgeMarkers=canyonMarkers.map(([z],i)=>[z,[0,65,-35,-125,15,110,20,-95,-35,30][i],i===0?63:51]);
let ridge=false,stages=canyonStages,starts=canyonStarts,markers=canyonMarkers;
function selectArea(isRidge){
 ridge=!!isRidge;
 stages=ridge?ridgeStages:canyonStages;
 starts=ridge?ridgeStarts:canyonStarts;
 markers=ridge?ridgeMarkers:canyonMarkers;
}
function surface(x,z){return ridge?ridgeHeight(x,z):canyonHeight(x,z)}
function canyonHeight(x,z){
 const a=abs(x),c=abs(x-centre(z)),q=abs(z-3190);
 const walls=1-smooth((q-440)/420);
 let y=lineY(z)-151+47*sin(z*.0045)+17*cos(x*.031+z*.009);
 y-=100*bell(z-270,260);
 y+=walls*smooth((c-70)/88)*(145+60*sin(z*.016+x*.016));
 y+=smooth((a-144)/285)*(275+118*cos(z*.011+x*.019)+58*sin(z*.032-x*.014)+34*sin(z*.067+x*.061));
 y=mix(y,336-abs(x)*.018,smooth((z-4780)/350)*(1-smooth((z-5310)/200))*(1-smooth((a-105)/80)));
 y=mix(y,18+max(0,6110-z)*.196,smooth((z-5390)/440)*(1-smooth((a-142)/295)));
 y=mix(y,0,smooth((z-6010)/288)*(1-smooth((a-145)/275)));
 y+=max(0,z-6880)*.48;
 if(z<200)y=mix(summit-1,y,smooth((z-2)/76));
 return y;
}
// The same continuous height function is used by flight, projection and terrain.
// A narrow, broken crest opens onto long spurs, then rounds out below the snow line.
function crest(z){
 return smooth(z/650)*(69*sin(z*.00295)-22*sin(z*.0091)+18*cos(z*.0057));
}
function ridgeHeight(x,z){
 const a=abs(x),d=abs(x-crest(z)),f=abs(z);
 const near=1-smooth((z-1800)/2000),hills=smooth((z-2060)/1700);
 const spine=1-smooth((d-24)/1300);
 const folds=sin(.014*z+.004*x)+.46*sin(z*.039-x*.018)+.27*cos(.086*z+.022*x);
 const grit=sin(x*.148+z*.089)*cos(x*.057-z*.12)+.38*sin(z*.31-x*.19);
 const relief=(67+30*sin(z*.0042))*sin(z*.0093+x*.002+sin(x*.005))+34*sin(z*.019-x*.006);
 const cap=summit-1;
 // Launch shelf above a near vertical face, followed by a serrated knife edge.
 const edge=cap-172*smooth((z-2)/38)-.34*max(0,z)
  -max(0,-z-9)*1.32-1.54*max(0,d-7)
  +smooth((max(z,d)-6)/34)*(25*folds+11*grit);
 const lo=clamp((f-180)/430);
 const crown=lineY(f)-182+near*(42*folds+10*grit)+hills*relief
  -(25+near*42)*abs(sin(z*.0051))
  -max(0,d-5)*(1.21*near+.085+.19*(1-hills));
 const ridgeline=mix(edge,crown,smooth(lo));
 const flanks=lineY(f)-635-.65*d+82*sin(z*.007+sin(x*.006))+24*folds+4*grit;
 const fall=mix(ridgeline,max(ridgeline,flanks),smooth((d-42)/210));
 const basin=-104+62*sin(x*.002+z*.001)+51*sin(z*.003-x*.001);
 // Distant, asymmetric ranges. Their summits are well below the launch.
 const feet=max(0,1-abs(z-2400)/6150);
 const range=smooth((a-1500)/3400)*feet;
 const outlying=range*(680+520*cos(x*.0027+z*.0015)+109*sin(z*.005+x*.009)+65*abs(sin(x*.011+z*.016)));
 const shoulder=(1-hills)*max(0,880-f*.25)*bell(d,1050);
 let y=max(basin+outlying+shoulder,fall);
 if(z>2200){
  const knolls=16+max(0,5100-z)*.14+111*sin(x*.003+z*.005+sin(z*.003))+41*sin(x*.006-z*.008);
  y=mix(y,max(y,knolls),hills*(1-spine*.85));
 }
 if(z>5200){
  // Reuse the exact village foundation, including the two upper lift stations.
  const apron=18+max(0,6110-z)*.196;
  y=mix(y,apron,smooth((z-5200)/630)*(1-smooth((a-120)/620)));
  const base=mix(apron,0,smooth((z-6010)/288));
  y=mix(y,base,smooth((z-5780)/230)*(1-smooth((a-190)/350)));
  if(z>5980&&z<6700)y+=159*bell(a-239,53)*smooth((a-148)/58)*smooth((z-5980)/210)*(1-smooth((z-6430)/270));
  if(z>6820){
   const lake=abs(x+470*sin(z*.0024)-230*sin(z*.004));
   const rolling=115+115*sin(.0027*x+.002*z)+98*cos(.0034*z-.0025*x);
   y=mix(y,rolling-370*bell(lake,460),smooth((z-6820)/990));
  }
 }
 return max(-115,y);
}
const hill={height:surface,center:()=>0,length:goal+40,home:{z:goal-530},
 valleyLifts:[{z:goal-328,side:1,chair:false},{z:goal-192,side:-1,chair:true}],
 homeLanes:z=>[[0,25],[54,7],[-54,7]]};
const archZ=2120,archY=lineY(archZ);
const columns=[];
for(let j=0;j<15;j++)for(const s of [-1,1]){
 const z=837+j*56+s*18;
 const x=s*(74+26*cos(j*1.67+s)+(j%3===0?50:0));
 columns.push({x,z,w:22+8*sin(j),top:lineY(z)+54+67*(1+cos(j*1.41+s))});
}
// Spatial buckets shared by scenery and contact detection.
const zones=new Map();
let obstacleArea='shared';
function obstacle(x,z,w,depth,y,type){
 for(let i=Math.floor((z-depth-25)/60);i<=Math.floor((z+depth+25)/60);i++){
  if(!zones.has(i))zones.set(i,[]);
  zones.get(i).push({x,z,w,depth,y,type,area:obstacleArea});
 }
}
function clearSpace(x,y,z){
 let gap=y-surface(x,z),what='Snow';
 const consider=(v,type)=>{if(v<gap){gap=v;what=type}};
 if(!ridge&&abs(z-archZ)<95){
  const dx=abs(x),opening=58-hypot(x,max(0,y-archY));
  consider(max(opening,dx-136,abs(z-archZ)-22,y-archY-100),'Rock arch');
 }
 if(!ridge&&z<1800)for(const p of columns){
  const d=hypot(x-p.x,z-p.z),w=p.w*clamp((p.top-y)/100,.06,1);
  consider(max(d-w,y-p.top),'Needle');
 }
 for(const p of zones.get(Math.floor(z/60))||[]){
  if(p.area!=='shared'&&p.area!==(ridge?'ridge':'canyon'))continue;
  if(y>p.y+max(30,gap))continue;
  const dx=abs(x-p.x),dz=abs(z-p.z);
  const lateral=p.type==='Tree'?hypot(dx,dz)-p.w*clamp((p.y-y)/10,.14,1):max(dx-p.w,dz-p.depth);
  consider(max(y-p.y,lateral),p.type);
 }
 for(const lift of hill.valleyLifts){
  const u=98+x*lift.side;
  if(u<0||u>317)continue;
  const h=surface(-98*lift.side,lift.z)+14+u*Math.tan(PI/6)-3.2*sin(PI*u/317);
  consider(hypot(abs(z-lift.z)-4,y-h)-.28,'Lift cable');
  consider(max(abs(z-lift.z)-7,abs(u)-5,y-h),'Lift station');
 }
 return {gap,what};
}
const wind=(x,z)=>.78*sin(z*.016)+.24*cos(x*.029+z*.023);
function pilot(id=0,start=0,pair=false){
 const z=starts[start][1],school=start===6,x=pair?(id?-1:1)*(school?5:1.55):0;
 const y=school?140:z?lineY(z):summit;
 return {id,start,x,z,y,yaw:0,roll:0,pitch:0,span:1,
  v:school?9.7:z?47:8,sink:school?4.8:z?16:-3,clock:0,phase:school?'silk':'wing',
  opening:school?1:0,left:0,right:0,flare:0,lift:0,armed:true,energy:1,spin:0,spinAge:0,spinDir:1,
  gap:0,agl:max(0,y-surface(x,z)-1),look:0,lookY:0,points:0,gates:0,passed:0,medals:[],place:'',outcome:'',
  nearest:1e6,peak:0,message:'',until:0,runout:0,records:[],path:[],result:null};
}
function announce(r,text){r.message=text;r.until=r.clock+2.4}
function award(r,title,value){
 if(r.medals.includes(title))return;
 r.medals.push(title);r.points+=value;announce(r,title+'   +'+value);
}
function settle(r,reason){
 const dist=hypot(r.x,r.z-goal);
 const clean=!reason&&r.phase==='silk'&&r.sink<=3.4&&r.v<9&&abs(r.roll)<.48;
 const hard=!reason&&r.phase==='silk'&&r.sink<7.6&&abs(r.roll)<.82;
 const onTarget=dist<21;
 const success=clean||hard;
 r.outcome=reason||(clean?'Soft landing':hard?'Firm landing':'Hard impact');
 const landing=success?Math.round((clean?600:175)+(onTarget?1000:dist<75?500:dist<200?250:0)+900*exp(-dist/22)):0;
 r.result={dist,clean,success,onTarget,landing,v:r.v,sink:r.sink,time:r.clock,score:Math.round(r.points)+landing};
 r.phase='done';r.runout=0;
}
function fly(r,k={}){
 if(r.result){
  r.runout+=dt;
  if(r.result.success&&r.runout<1.6){
   r.v=ease(r.v,0,3.8);r.z+=cos(r.yaw)*r.v*dt;r.x+=sin(r.yaw)*r.v*dt;
   r.y=surface(r.x,r.z)+1;
  }
  return;
 }
 const oldZ=r.z,steer=clamp(k.turn||0,-1,1),pitch=clamp(k.pitch||0,-1,1);
 r.clock+=dt;
 r.look=ease(r.look,k.look||0,8);r.lookY=ease(r.lookY,k.lookY||0,8);
 if(k.open&&r.phase==='wing'){
  r.phase='opening';r.deployAt=r.clock;r.spinAge=0;r.spin=0;
 }
 if(r.phase==='wing'){
  const sweep=clamp((k.right||0)-(k.left||0),-1,1);
  const bank=clamp(steer*.91+(k.carve||0)*1.26,-1.3,1.3);
  r.roll=ease(r.roll,bank,4.4);
  r.pitch=ease(r.pitch,clamp(pitch+sweep*.62,-1,1),3.5);
  const aim=r.pitch,dive=max(aim,0),up=max(-aim,0);
  // Kinetic energy bought with altitude. Pulling up sacrifices speed,
  // and below trim speed the fabric loses lift and the pilot sinks.
  const speed=hypot(r.v,r.sink);
  r.span=ease(r.span,clamp(1-.33*dive+.16*up-.10*clamp((speed-50)/20),.65,1.16),5.8);
  const support=smooth((speed-13)/24);
  const trim=.335*r.v+34*dive-27*up*clamp((r.v-31)/27);
  const desired=trim+abs(r.roll)*5;
  const acceleration=mix(9.81,clamp((desired-r.sink)*2.3,-15,9.81),support);
  r.sink+=acceleration*dt;
  const drag=(.00140+.00044*up+.00026*abs(r.roll)-.00031*dive+.00032*(r.span-1))*speed*speed;
  const work=9.81*r.sink-drag*speed;
  r.v=clamp(Math.sqrt(max(0,speed*speed+2*dt*work-r.sink*r.sink)),8,73);
  r.yaw+=dt*r.roll*(.57+abs(k.carve||0)*.23);
  if(k.spin&&!r.spinAge&&r.clock>.8){r.spinAge=dt;r.spinDir=Math.sign(k.spin)}
  if(r.spinAge){r.spinAge+=dt;r.spin=r.spinDir*tau*smooth(r.spinAge/1.16);if(r.spinAge>=1.16){r.spinAge=0;r.spin=0}}
 }else if(r.phase==='opening'){
  r.opening=smooth((r.clock-r.deployAt)/1.5);
  r.roll=ease(r.roll,0,4);r.pitch=ease(r.pitch,0,6);
  r.v=ease(r.v,9.7,.38+3.9*r.opening);
  r.sink=ease(r.sink,4.8,.25+4.7*r.opening);
  if(r.opening===1)r.phase='silk';
 }else{
  // Independent steering toggles, harness input, front risers and a
  // transient flare. Holding deep brakes indefinitely bleeds off lift.
  const flare=k.flare||min(k.left||0,k.right||0)>.88;
  if(flare&&r.armed){r.lift=r.energy;r.armed=false;r.energy=0}
  if(!flare){r.armed=true;r.energy=clamp(r.energy+dt*.24)}
  r.lift=max(0,r.lift-dt*.55);
  r.flare=ease(r.flare,flare?1:0,6);
  const brake=max(r.flare,max(0,-pitch)*.82);
  r.left=ease(r.left,max(brake,k.left||0),5);
  r.right=ease(r.right,max(brake,k.right||0),5);
  const both=min(r.left,r.right),turn=clamp(steer*.65+r.left-r.right,-1.15,1.15);
  r.roll=ease(r.roll,turn*.88,3.1);
  r.yaw+=r.roll*dt*1.38;
  r.pitch=ease(r.pitch,pitch*.33-both*.45,3);
  const dive=max(pitch,0)*(1-both);
  r.v=ease(r.v,9.7+7*dive-6.6*both,1.5+both*1.95);
  const sink=4.8+4*dive**3-2.9*both+4.8*smooth((both-.72)/.28)+5*r.roll*r.roll-10*r.lift;
  r.sink=ease(r.sink,max(1.55,sink),3.9);
 }
 r.yaw=wrap(r.yaw);
 r.x+=dt*(sin(r.yaw)*r.v+wind(r.x,r.z)*r.opening);
 r.z+=dt*cos(r.yaw)*r.v;r.y-=dt*r.sink;
 r.peak=max(r.peak,hypot(r.v,r.sink));
 const floor=surface(r.x,r.z);r.agl=r.y-floor-1;
 const {gap,what}=clearSpace(r.x,r.y,r.z);r.gap=gap;
 if(ridge?(abs(r.x)>4900||r.z< -3900||r.z>10500):(abs(r.x)>490||r.z< -15||r.z>7250)){settle(r,'Outside valley');return}
 if(r.clock>.45&&what!=='Snow'&&gap<.66){settle(r,what+' contact');return}
 if(r.agl<=0&&r.clock>.45){
  const steep=hypot(surface(r.x+1,r.z)-floor,surface(r.x,r.z+1)-floor)>.62;
  r.y=floor+1;settle(r,steep?'Mountain contact':!ridge&&r.z>5100&&r.z<5360&&abs(r.x)<100?'Ice contact':'');return;
 }
 if(r.phase!=='wing')return;
 if(r.clock>3){
  r.nearest=min(r.nearest,gap);
  const factor=gap<2?15:gap<5?8:gap<15?4:gap<30?2:1;
  r.points+=dt*r.v*.085*factor;r.combo=factor;
 }
 for(const [i,[z,x,w]] of markers.entries()){
  if(oldZ<z&&r.z>=z&&r.passed<=i){
   r.passed=i+1;
   if(hypot(r.x-x,r.y-lineY(z))<w){r.gates++;r.points+=150;announce(r,'Gate '+(i+1)+'   +150')}
  }
 }
 if(ridge){
  if(oldZ<1100&&r.z>=1100&&abs(r.x-crest(r.z))<65)award(r,'Crest line',300);
  if(r.z>1500&&r.z<3500&&r.agl<48)award(r,'Ridge skimmer',450);
  if(r.z>3700&&r.z<5300&&r.agl<38)award(r,'Hill runner',400);
  return;
 }
 if(r.z>1540&&r.z<1570&&abs(r.x)<45&&r.y<lineY(r.z)+55)award(r,'Thread the Needle',300);
 if(oldZ<archZ&&r.z>=archZ&&abs(r.x)<56&&r.y<archY+57)award(r,'Cathedral Arch',450);
 if(r.z>3700&&r.z<3720&&abs(r.x-centre(r.z))<65&&r.y<lineY(r.z)+40)award(r,'Canyon run',300);
 if(r.z>5100&&r.z<5360&&r.agl<12&&abs(r.x)<90)award(r,'Ice skimmer',500);
}
// The two pilots share the space above the field. Keep inflating wings apart
// only for side-by-side approaches. Crossing at other heights is allowed.
function separate(a,b){
 if(!a.opening||!b.opening||a.result||b.result||abs(a.y-b.y)>=6||abs(a.z-b.z)>=3)return;
 const overlap=9*min(a.opening,b.opening)-abs(a.x-b.x);
 const dx=Math.sign(a.x-b.x||1)*min(3,max(0,overlap)*2.6)*dt;
 a.x+=dx;b.x-=dx;
}
const flareHeight=3.2;
function deployCue(r){
 const reach=r.z+cos(r.yaw)*(max(0,r.y-1)*2.02+28)-goal;
 return (r.z>4750&&reach>=10&&cos(r.yaw)>.5)||(r.agl<65&&r.clock>4)||r.z>=6000;
}
// Live projection at the present heading and descent rate. Includes wind
// drift and intersects the actual slope instead of a flat ground plane.
function projection(r){
 const v=r.phase==='silk'?r.v:9.7,sink=r.phase==='silk'?max(1.9,r.sink):4.8;
 let x=r.x,z=r.z,y=r.y;
 for(let i=0;i<220;i++){
  x+=(v*sin(r.yaw)+wind(x,z))*.4;z+=v*cos(r.yaw)*.4;y-=sink*.4;
  if(y<=surface(x,z)+1)return {x,z,t:(i+1)*.4};
 }
 return null;
}
if(typeof module!=='undefined')module.exports={pilot,fly,projection,dt,goal,markers,surface,lineY,selectArea,ridgeHeight,separate,flareHeight,deployCue};
