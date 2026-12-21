'use strict';
const S=require('./slide-physics.js'), assert=require('node:assert/strict');
function heat({duo=true, mode='clean', weak=-1, late=false, brake=false, lookahead=2}={}){
 let carouselSeconds=0,highSeconds=0,finalG=0,finalSpeed=0;
 let exitTime,turn14;
 const openingBanks=[0,0];
 const r=S.create(duo),next=[0,0],feet=[1,-1];
 for(let tick=0;tick<24000&&r.phase!=='stopped';tick++){
  const t=S.at(r.d+lookahead);
  const steps=feet.map((f,i)=>{
   if(tick<next[i]||(i===weak&&tick>0))return 0;
   next[i]=tick+Math.round((.335-.012*r.v)*120);
   return feet[i]=-f;
  });
  const steer=S.clamp(t.k*r.v*r.v/20-r.u*.14-r.q*.17,-1,1);
  S.step(r,{steps,loads:[r.d>44,!late&&r.d>44],steer:mode==='clean'?steer:mode==='rail'?1:0,
   lean:mode==='clean'?Math.sign(t.k):0,brake:brake&&r.d>580&&r.d<630?1:0});
  for(const k of ['v','d','q','u','time'])assert.ok(Number.isFinite(r[k]));
  const here=S.at(r.d),edge=S.bank(here,r.q).edge;
  assert.ok(r.v<=r.cap&&Math.abs(r.q)<=edge-.55);
  for(const [i,bank] of openingBanks.entries()){
   const {a,b}=S.curves[i];
   if(r.d>=a&&r.d<b)openingBanks[i]=Math.max(bank,Math.abs(S.surface(here,r.q).roll)*180/Math.PI);
  }
  if(r.d>=S.curves[12].b&&exitTime===undefined)exitTime=r.time;
  if(r.d>=S.curves[13].a&&!turn14){
   turn14={duration:r.time-exitTime,angle:Math.abs(S.surface(here,r.q).roll)*180/Math.PI,kph:r.v*3.6};
  }
  if(r.d>=S.curves.at(-1).a&&r.d<S.curves.at(-1).b){
   finalG=Math.max(finalG,r.loadG);finalSpeed=Math.max(finalSpeed,r.v*3.6);
  }
  if(S.carousel&&r.d>=S.carousel.a&&r.d<S.carousel.b){
   carouselSeconds+=S.dt;
   if(Math.abs(S.surface(here,r.q).roll)>Math.PI/3)highSeconds+=S.dt;
  }
 }
 assert.equal(r.phase,'stopped');assert.ok(r.d>S.length&&r.d<S.end);
 assert.equal(r.splits.length,6);assert.equal(r.finish,r.splits[5]);
 assert.ok(r.splits.every((t,i)=>Number.isInteger(t)&&(!i||t>r.splits[i-1])));
 return {...r,openingBanks,turn14,carouselSeconds,highSeconds,finalG,finalSpeed};
}
const clean=heat(),solo=heat({duo:false}),coast=heat({mode:'coast'}),rail=heat({mode:'rail'});
assert.equal(S.curves.length,16);
assert.equal(S.length,2800);
assert.ok(S.flat*2===1.16);
assert.ok(Math.abs(S.at(S.carousel.b).yaw-S.at(S.carousel.a).yaw-2*Math.PI)<1e-8);
assert.ok(clean.carouselSeconds>8&&clean.carouselSeconds<10);
assert.ok(coast.highSeconds>6);
for(const course of S.courses)for(let d=0;d<course.length;d++){
 const t=course.at(d);
 for(const side of [-1,1]){
  assert.equal(S.surface(t,side*S.flat).h,0);
  assert.ok(S.surface(t,side*(S.flat+.01)).h>0);
  const rim=S.surface(t,side*S.bank(t,side).edge);
  assert.ok(Math.abs(rim.h-(side<0?t.left:t.right))<1e-8);
 }
}
// Crossing the center on flat ice must carry the sled up the opposite wall.
const traverse=S.create();
Object.assign(traverse,{phase:'run',d:5,q:-.65,u:6,v:15});
for(let i=0;i<50;i++)S.step(traverse);
assert.ok(traverse.q>S.flat&&traverse.u>0);
assert.equal(clean.hits,0);assert.ok(clean.pushSpeed>10.5&&clean.peak>40);
assert.ok(coast.hits>=2&&coast.finish>clean.finish);
assert.ok(rail.finish>coast.finish);
assert.ok(heat({weak:0}).finish>clean.finish);
assert.ok(heat({weak:1}).finish>clean.finish);
assert.ok(heat({late:true}).finish>clean.finish);
assert.ok(heat({brake:true}).finish>clean.finish);
assert.deepEqual(heat().splits,clean.splits);
assert.equal(solo.crew[1].auto,false);
for(const c of S.curves){
 const d=(c.a+c.b)/2,t=S.at(d),side=-Math.sign(t.k);
 const rim=S.surface(t,side*S.bank(t,side).edge);
 assert.ok(Math.abs(rim.h-c.height)<1e-8);
 assert.ok(c.dir===-side);
 if(c===S.carousel)assert.ok(Math.abs(rim.roll)>Math.PI/2);
}
console.log('Glacier Pass checks passed. Times in hundredths', {solo:solo.finish,team:clean.finish,coast:coast.finish,rail:rail.finish,topKph:clean.peak*3.6,carousel:clean.carouselSeconds,coastAbove60:coast.highSeconds});
for(let i=5;i<16;i++)assert.ok(S.curves[i].a-S.curves[i-1].b>=34);
function impact(u){
 const r=S.create();
 Object.assign(r,{phase:'run',d:10,q:S.bank(S.at(10),1).edge-.56,u,v:36});
 S.step(r);
 assert.equal(r.hits,1);
 return (36-r.v)/36;
}
const light=impact(1),hard=impact(6);
assert.ok(hard>.09&&light>0&&light<hard);
const original=S.create();
S.select(1);
assert.notEqual(original.course.id,S.course.id);
assert.equal(original.course.length,2800);
assert.equal(S.length,1450);
assert.ok(Math.abs(S.at(S.length).y+152)<.01);
assert.ok(S.at(S.length).pitch<0);
const grades=Array.from({length:S.length},(_,i)=>Math.tan(S.at(i).pitch));
assert.ok(Math.abs(Math.max(...grades)-.20)<1e-6&&grades[228]>.199);
assert.deepEqual(S.curves.map(c=>c.dir),[1,-1,-1,1,-1,-1,1,1,-1,-1,1,-1,1,-1,1,1]);
assert.equal(S.curves[7].a-S.curves[6].b,61);
// Technical Safety BC, Appendix 2, WSC Track Map (approximate centreline metres).
const radii=[10,15,70,20,100,25,30,70,33,32,33,37,70,33,32,32];
S.curves.forEach((curve,i)=>{
 const {a,b,dir,from,yaw}=curve;
 const mid=(a+b)/2;
 assert.ok(!i||a>=S.curves[i-1].b);
 assert.ok(Math.abs(S.at(mid).k-dir/radii[i])<1e-9);
 assert.ok(Math.abs(S.at(a).k)+Math.abs(S.at(b).k)<1e-9);
 assert.ok(Math.abs(S.at(a).yaw-from)+Math.abs(S.at(b).yaw-yaw)<1e-9);
 for(let d=a;d<b;d++){
  const k=dir*S.at(d).k;
  assert.ok(k>=0&&k<=1/radii[i]+1e-9);
 }
});
// A folded section of terrain or the uphill outrun must not cut through the chute.
for(let d=0;d<=S.end;d+=4){
 const p=S.at(d);
 for(let e=0;e<d-60;e+=4){
  const q=S.at(e);
  assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>25);
 }
}
const [gold,holky,left,right]=S.curves.slice(11,15);
assert.equal(gold.b,holky.a);
assert.equal(left.b,right.a);
assert.equal(left.a-holky.b,38);
assert.ok(left.a<S.splits[4]&&S.splits[4]<left.b);
for(let d=holky.b;d<=left.a;d+=.5){
 assert.equal(Math.abs(S.at(d).k),0);
 assert.ok(Math.abs(S.at(d).yaw-holky.yaw)<1e-9);
}
assert.ok(Math.abs(S.curves[15].yaw-S.curves[15].from-Math.PI)<1e-9);
assert.ok(new Set(S.bridges.filter(d=>d>0&&d<S.length)).size>=4);
// A high-speed entry must use the original lateral force even at high G.
const bankRun=S.create();
Object.assign(bankRun,{phase:'run',v:42,d:1330,q:-6.95,steer:1,lean:1});
const bankAngle=()=>Math.abs(S.surface(S.at(bankRun.d),bankRun.q).roll)*180/Math.PI;
assert.ok(bankAngle()>89);
while(bankAngle()>65&&bankRun.time<1)S.step(bankRun,{steer:1,lean:1});
assert.ok(bankRun.time<.72&&bankRun.hits===0);
const flatRun=S.create();
Object.assign(flatRun,{phase:'run',v:40,d:1330});
const k=S.at(flatRun.d).k;
S.step(flatRun);
assert.ok(Math.abs(flatRun.u+40*40*k*S.dt)<1e-9);
const swift=heat(),free=heat({mode:'coast'});
// Keep testing the earlier pilot's five-metre steering preview as well.
const early=heat({lookahead:5});
assert.ok(early.hits<=1&&early.turn14.angle<20);
assert.equal(swift.hits,0);
assert.ok(swift.openingBanks.every(angle=>angle>40&&angle<70));
// At race speed a clean line should be down off the previous bank before the reversal.
assert.ok(swift.turn14.kph>140&&swift.turn14.duration>.85&&swift.turn14.angle<20);
// At 150 km/h a 32 m apex gives about 5.5 G including gravity.
assert.ok(swift.finalG>5.4&&swift.finalG<5.9&&swift.finalSpeed>150);
assert.ok(free.hits>0&&free.finish>swift.finish);
assert.deepEqual(heat().splits,swift.splits);
console.log('Whistler checks passed', {openingBanks:swift.openingBanks,recovery:bankRun.time,solo:heat({duo:false}).finish,team:swift.finish,turn14:swift.turn14,coast:free.finish,ThunderbirdKph:swift.finalSpeed,peakG:swift.finalG});
for(const [second,order] of [[8100,[0,1,1,0]],[7900,[0,1,0,1]],[8000,[0,1,0,1]]]){
 const match=S.contest();
 const submit=time=>match.submit({finish:time,splits:Array.from({length:6},(_,i)=>time-5000+i*1000)});
 submit(8000);submit(second);
 assert.deepEqual(match.order,order);
 submit(8000);
 for(let i=0;i<5;i++)assert.equal(match.difference(i,3000+i*1000),Math.min(8000,second)-Math.max(8000,second));
 submit(8000+Math.abs(8000-second));
 assert.equal(match.total(0),match.total(1));
 assert.throws(()=>submit(8100));
}
for(const course of S.courses)for(const discipline of [1,2]){
 S.select(course.index);
 const r=S.create(false,discipline);
 for(let t=0;t<24000&&r.phase!=='stopped';t++){
  S.step(r,{start:true,steps:[t%30===0?1:t%30===15?-1:0],loads:[r.d>44]});
  assert.ok(Number.isFinite(r.q)&&r.v<=r.sport.cap);
 }
 assert.equal(r.splits.length,6);
 assert.equal(r.phase,'stopped');
 console.log(S.name,r.sport.name,'complete',r.finish);
}
