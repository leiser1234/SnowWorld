'use strict';
// Run with node biathlon-checks.cjs. No packages or graphics device needed.
const assert=require('node:assert/strict');
const N=require('./biathlon-core.js');
const advance=(r,sec,input)=>{for(let j=0;j<Math.round(sec/N.dt);j++)N.step(r,input)};
const rush=()=>({push:true}),pace=r=>({
 push:r.energy>.36 || r.lap===r.laps&&r.d>r.course.length-130,
 rest:r.lap<r.laps&&r.d>r.course.length-40
});
function drive(r,plan){
 const prev=r.phase;
 let climb=false,tuck=false;
 for(let j=0;j<300/N.dt&&r.phase===prev;j++){
  N.step(r,plan(r));
  assert(r.energy>=0&&r.energy<=1&&r.v<=15.7&&Math.abs(r.x)<=3.28);
  climb ||= r.climb>.9;
  tuck ||= r.tuck>.95;
 }
 assert.notEqual(r.phase,prev);
 if(prev==='ski')assert(climb&&tuck);
}
function lineUp(r,index,off=0){
 const p=N.aim(r);
 r.aimX+=(index-2)*N.spacing-p.x;
 r.aimY+=off-p.y;
}
function race(track,stops,rule,plan,misses=0){
 const r=N.create(track,stops,rule);
 assert.equal(N.fire(r),null);assert(!N.reload(r));N.start(r);
 for(let lap=1;lap<=stops;lap++){
  assert.equal(r.lap,lap);
  drive(r,plan);
  assert.equal(r.phase,'enter');
  assert(!N.inScope(r));
  assert.equal(r.checks.length,lap*5);
  assert.equal(N.fire(r),null);
  advance(r,N.entry+.025);
  assert.equal(r.phase,'shoot');assert(N.inScope(r));
  assert(r.loaded&&!r.plates.some(Boolean));
  for(let i=0;i<5;i++){
   lineUp(r,i,i<misses?N.radius+.001:N.radius-.001);
   assert.equal(N.fire(r),i>=misses);
   assert.equal(N.fire(r),null);
   if(i<4){
    assert(N.reload(r));
    assert(!N.reload(r));
    advance(r,N.interval-.025);
    assert.equal(N.fire(r),null);
    advance(r,.025);
    assert(r.loaded);
   }
  }
  assert.equal(r.phase,'leave');assert(!N.reload(r));
  advance(r,N.exit+.025);
  if(rule==='loop'&&misses){
   assert.equal(r.loops,misses);
   assert.equal(r.phase,'penalty');
   drive(r,plan);
   assert(r.rows.at(-1).extra>3*misses);
  }
  assert.equal(r.phase,'ski');
  assert.equal(r.lap,lap+1);
  assert.equal(r.rows.at(-1).hits,5-misses);
 }
 drive(r,plan);
 assert.equal(r.phase,'done');
 assert.equal(r.rows.length,stops+1);
 assert.equal(r.rows.at(-1).hits,null);
 assert.equal(r.checks.length,5*r.laps);
 const sum=r.rows.reduce((n,x)=>n+x.ski+x.range+x.extra,0);
 assert(Math.abs(sum-r.time)<1e-6);
 assert.equal(N.time(r),Math.round(r.time*100)/100+(rule==='time'?misses*stops*4:0));
 const t=r.time;advance(r,1);assert.equal(r.time,t);
 return r;
}
for(const c of N.courses){
 assert.deepEqual(c.at(-1),c.at(c.length-1));
 assert.deepEqual(c.at(0),c.at(c.length));
 const slow=race(c.id,3,'time',rush),quick=race(c.id,3,'time',pace);
 assert(slow.time>quick.time);
 assert(slow.energy<.1);
 if(!c.id)assert(quick.rows[0].ski>26&&quick.rows[0].ski<34);
 console.log(c.name,'paced',quick.rows.map(row=>row.ski.toFixed(1)),'always push',slow.rows.map(row=>row.ski.toFixed(1)));
 for(let n=1;n<=5;n++)for(const rule of ['time','loop'])race(c.id,n,rule,pace,n%3);
}
const a=N.create(),b=N.create();
assert.equal(a.stops,3);assert.equal(a.laps,4);
N.start(a);N.start(b);
while(a.phase==='ski'||b.phase==='ski'){
 N.step(a,pace(a));N.step(b);N.compare(a,b);
 assert.equal(a.splits.length,Math.min(a.checks.length,b.checks.length));
}
assert.equal(a.splits.length,5);
assert(a.splits.every((g,i)=>g===-b.splits[i]));
advance(a,.2);a.pulse=153;
const drift=()=>{const p=N.aim(a);return Math.hypot(p.x-a.aimX,p.y-a.aimY)};
a.energy=1;const fresh=drift();a.energy=0;assert(drift()>fresh*1.4);
a.energy=1;advance(a,.6,{focus:true});assert(a.focus>.95);
advance(a,2.3,{focus:true});assert(a.empty);
advance(a,1.6,{focus:false});assert(!a.empty);
lineUp(a,1);
assert(N.fire(a));advance(a,5);assert(!a.loaded);
assert.equal(N.fire(a),null);
assert(N.reload(a));advance(a,1);
lineUp(a,1);assert.equal(N.fire(a),false);
assert.equal(b.shots.length,0);
console.log('All courses, stop counts, penalties, final laps, stamina, aiming, reload and splits passed.');
