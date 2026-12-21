'use strict';
const {hill,skier,advance,knifeEdge}=require('./glacier.js');
const assert=require('node:assert/strict');
const {abs,max,min,atan,hypot}=Math;
const clamp=(v,a=0,b=1)=>max(a,min(b,v));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
assert(abs(hill.distance-3*knifeEdge)<.001);
let measured=0;
for(let i=1;i<=7620;i++){
 const z=hill.s*i,p=z-hill.s;
 measured+=hypot(hill.s,hill.piste(z)-hill.piste(p),hill.height(hill.piste(z),z)-hill.height(hill.piste(p),p));
}
assert(abs(measured-hill.distance)<.01);
assert(hill.half>120);
assert(hill.jumps.length===6&&hill.woods.length===2);
assert(hill.height(0,hill.jumps[3].z)>hill.height(0,hill.jumps[3].z-23));
assert(abs(hill.height(0,hill.lake.z+110)-hill.height(0,hill.lake.z+192))<.01);
function straight(timing,start=0){
 const r=skier(start);
 let next=start?start-1:0;
 for(let i=0;i<36000&&!r.finished;i++){
  const j=hill.jumps[next],jump=!!j&&j.z-r.z<=timing;
  if(jump)next++;
  advance(r,{push:i===0,tuck:true,jump});
  assert(r.speed<=200/3.6&&Number.isFinite(r.y));
  if(hill.forest(r.x,r.z))assert(r.air>17);
  if(r.z>hill.lake.z+100&&r.z<hill.lake.z+211)assert(r.air>0);
 }
 assert(r.finished&&r.next===6);
 const launches=r.log.filter(f=>f.feature);
 assert.equal(launches.length,7-(start||1));
 for(const f of launches)assert(f.time>3&&f.distance>205);
 return launches;
}
const natural=straight(-Infinity),boost=straight(10);
for(const timing of [25,2,0,-2]){
 const timed=straight(timing);
 timed.forEach((f,i)=>assert(f.distance>natural[i].distance+35));
}
for(const j of hill.jumps)assert.equal(straight(-Infinity,j.i+1)[0].feature,j);
console.table(natural.map((f,i)=>({name:f.feature.name,natural_m:Math.round(f.distance),boost_m:Math.round(boost[i].distance),boost_s:boost[i].time.toFixed(1)})));
// Follow each marked alternative with normal steering and no jump input.
for(const j of hill.woods){
 const r=skier(j.i+1);
 let maxError=0,highest=0;
 for(let i=0;i<5000&&r.z<j.z+520;i++){
  const aim=z=>hill.center(z)*smooth((z-j.z+450)/120)+hill.bypass(z);
  const steer=clamp((atan((aim(r.z+21)-r.x)/21)-r.a)*5,-1,1);
  advance(r,{push:!i,tuck:true,steer});
  maxError=max(maxError,abs(aim(r.z)-r.x));highest=max(highest,r.air);
  assert(!r.trees);
 }
 assert(r.z>j.z+510&&maxError<9&&highest<2);
}
for(const side of [1,-1]){
 const r=skier(2);
 for(let i=0;i<1500;i++){
  advance(r,{push:!i,steer:side,tuck:true});
  assert(abs(r.x-hill.center(r.z))<=hill.half+.0001);
 }
}
const r=skier();
for(let i=0;i<600;i++)advance(r,{push:!i});
for(let i=0;i<420;i++)advance(r,{stop:!i});
assert(r.stop&&r.speed===0);
advance(r,{push:true});assert(!r.stop&&r.speed>3);
console.log('Length, practice starts, lip timing, clearance, bypasses, edges and stopping passed.');
const {falcon,skyfall,onLake,onRiver}=require('./glacier.js');
const majors=falcon.jumps.filter(j=>j.big);
assert.equal(majors.length,3);
assert.equal(falcon.jumps.length,7);
assert(falcon.height(0,0)-falcon.height(0,100)>180);
// Verify every integer takeoff speed in the requested range, with and
// without the extra pop. Compare contact to the actual surface tangent.
let shallow=90,steep=0;
for(const j of majors)for(let km=160;km<=200;km++)for(const pop of [false,true]){
 const s=skier(j.i+1,falcon);
 s.z=j.z-.5;s.y=falcon.height(0,s.z);s.started=true;s.speed=km/3.6;
 for(let n=0;n<2400&&!s.latest;n++){
  advance(s,{jump:pop&&!n,tuck:true,flip:true,eagle:true,daffy:true});
  const d=s.z-j.z;
  if(j===falcon.range&&abs(d-119)<57)assert(s.air>18);
  if(j===falcon.village&&abs(s.z-falcon.lift.z)<=4.25)assert(s.air>falcon.lift.height+6);
 }
 assert(s.latest?.feature===j&&s.latest.flips>1);
 assert(s.latest.didDaffy&&s.latest.didEagle&&s.latest.landing);
 assert(s.latest.flip===0&&s.latest.pose===0);
 const grade=(falcon.height(0,s.z-1)-falcon.height(0,s.z+1))/2;
 const angle=atan(grade)*180/Math.PI;
 shallow=min(shallow,angle);steep=max(steep,angle);
 assert(angle>42&&angle<57);
}
console.log('246 approaches passed. Slope range',shallow.toFixed(1),steep.toFixed(1),'degrees.');
for(const j of [falcon.village,falcon.fast]){
 const s=skier(j.i+1,falcon);
 let err=0;
 for(let n=0;n<5500&&s.z<j.z+750;n++){
  const a=atan((falcon.bypass(s.z+20)-s.x)/20);
  advance(s,{push:!n,tuck:true,steer:clamp((a-s.a)*6,-1,1)});
  err=max(err,abs(falcon.bypass(s.z)-s.x));
  assert(!s.air);
 }
 assert(err<5&&s.z>j.z+740);
 if(j===falcon.fast)assert(abs(s.peak*3.6-260)<.01);
}
for(const c of [falcon,skyfall]){
 const s=skier(0,c);
 let atCap=0;
 for(let n=0;n<42000&&!s.finished;n++){
  advance(s,{push:!n,tuck:true,flip:true,eagle:true,daffy:true});
  if(s.speed*3.6>=199.5)atCap+=1/120;
 }
 assert(s.finished&&s.next===c.jumps.length);
 assert(atCap<(c===falcon?60:30));
 assert(abs(s.clock-(c===falcon?175.88:162.38))<1);
 console.log(c===falcon?'Falcon':'Skyfall',s.clock.toFixed(2),'s,',atCap.toFixed(2),'s displaying 200 km/h');
 const flips=s.log.filter(f=>f.flips);
 assert.equal(flips.length,c===falcon?3:6);
 assert(s.log.every(f=>!f.eligible||f.landing&&!f.flip&&!f.pose));
 if(c===falcon){
  assert(s.breakup&&onRiver(c,s.breakup.x,s.breakup.z));
  assert.equal(s.cracks.length,1);const impact=s.cracks[0];
  assert(onLake(c,impact.x,impact.z)>.5&&impact.y===c.height(impact.x,impact.z));
  assert(s.log.every(f=>!f.feature||f.feature.big||!f.eligible));
 }
 const hop=skier(1,c);
 for(let n=0;n<350;n++)advance(hop,{push:n===0,jump:n===60,flip:true,eagle:true,daffy:true});
 assert(hop.latest&&!hop.latest.eligible&&!hop.latest.flips);
}
console.log('Both mountains, ice impact, village trail, speed bypass, trick eligibility and recovery passed.');

for(const u of [119,223,357])assert(falcon.rangeHeight(65,falcon.range.z+u)>10);
assert(falcon.rangeHeight(65,falcon.range.z+500)===0);
const lip=falcon.shelf.z;
assert(falcon.woodsDensity(lip-400)<.35&&falcon.woodsDensity(lip+467)>.95);
assert(!falcon.river(lip+551)&&!falcon.woodsDensity(lip+574));
for(const pop of [true,false]){
 const s=skier(5,falcon);
 let jumped=false,sweep=0;
 for(let step=0;step<4000&&s.z<lip+550;step++){
  const jump=pop&&!jumped&&s.z>=lip-10;
  jumped||=jump;
  advance(s,{tuck:true,push:!step,jump});
  if(s.breakup&&s.clock-s.breakup.when<3){
   assert(onRiver(falcon,s.x,s.z));
   assert(!s.air);sweep++;
  }
 }
 assert(sweep>=359);
}
console.log('Sawtooth, forest, natural and boosted river landings passed.');

// Downhill arch approach, chute runout and both tree trails.
function followTrail(start,target,until,carve=false){
 const s=skier(start,falcon);
 let maxError=0;
 for(let n=0;n<9500&&!s.finished&&s.z<until;n++){
  const look=carve?26:15;
  const steer=clamp((atan((target(s.z+look)-s.x)/look)-s.a)*6,-1,1);
  advance(s,{push:!n,tuck:!carve,steer,sharp:carve&&abs(steer)>.28});
  maxError=max(maxError,abs(s.x-target(s.z)));
  if(start===1&&abs(s.z-falcon.archZ)<7)assert(abs(s.x)<3&&!s.air);
  if(start===6&&s.z-falcon.fast.z>=570&&s.z-falcon.fast.z<=812)assert(s.speed*3.6>259);
 }
 assert(s.z>=until);
 return maxError;
}
assert(followTrail(1,z=>max(0,falcon.bypass(z)),falcon.archZ+11)<8);
assert(followTrail(6,falcon.bypass,falcon.fast.z+830)<5);
assert.equal(falcon.limit(0,falcon.fast.z+750),200);
assert.equal(falcon.limit(0,falcon.fast.z+990,true),200);
for(const side of [-1,1]){
 for(const route of ['all','late','switch']){
  function line(z){
   const t=z-falcon.home.z,lanes=falcon.homeLanes(z).filter(([x])=>x*side>0);
   if(!lanes.length||route==='late'&&t< -258)return 0;
   if(route==='switch'&&t>=-9)return 0;
   if(route==='switch'||t< -390||route==='late'&&t< -134)return lanes.at(-1)[0];
   return lanes[0][0];
  }
  assert(followTrail(7,line,falcon.length,true)<6.8,route+' missed a trail');
 }
}
console.log('Zermatt arch, 260 km/h runout, tree connectors and final village turns passed.');

// Snow Roll now bends across the mountain and back. Exercise both walls,
// a full tuck, manual hops, holding an edge, and the transition to snow.
assert(!falcon.pass(falcon.lake.start));
const section=u=>falcon.pass(falcon.roll.z+u);
assert(section(-260).x< -48&&section(57).x>79&&section(431).x===0);
assert(section(260).roof>2*section(0).roof&&section(431).width<1.7);
for(const steer of [-1,0,1])for(const slide of [false,true]){
 const s=skier(2,falcon);
 let peak=0,throat=false;
 for(let i=0;i<12500&&s.z<falcon.roll.z+501;i++){
  advance(s,{push:!i,tuck:true,slide,stop:slide&&!i,steer,jump:steer!==0&&i%119===0});
  if(!i&&slide)assert(s.sliding&&!s.stop);
  const p=falcon.pass(s.z);
  if(!p?.inside)continue;
  peak=max(peak,s.speed*3.6);
  assert(!s.stop&&s.speed>10&&p.roof-s.air>3);
  assert(abs(s.x-p.x)<p.width);
  if(p.u>=428){
   throat=true;
   assert(abs(s.x)<.45&&s.air<.12);
  }
 }
 assert(throat&&!s.sliding&&s.z>falcon.roll.z+500);
 if(!steer)assert(slide?peak<90:peak>193);
}
const glide=skier(2,falcon);
for(let i=0;i<11000&&glide.z<falcon.roll.z+250;i++){
 advance(glide,{push:i===0,slide:glide.z<falcon.roll.z,tuck:true});
}
assert(!glide.sliding&&glide.speed*3.6>145);
console.log('Snow Roll chamber, throat clearance, slide braking and release passed.');
