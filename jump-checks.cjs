'use strict';
const assert=require('node:assert/strict');
const {jumper,step,dt,atMetres,metres,lipTime,takeoffLabel,finishReaction}=require('./jump-physics.js');
function simulate({level=1,wind=0,profile=1,when=.18,arms=[0,0,0,0],assist=true,tuck=true,early=false}={}){
 const r=jumper(level,wind,profile);r.phase='inrun';r.v=2.1;
 let sent=false,scoreTime,points;
 for(let n=0;n<25/dt&&r.phase!=='done';n++){
  const takeoff=r.phase==='inrun'&&!sent&&when>0&&lipTime(r)<=when;
  if(takeoff)sent=true;
  const assistTap=assist&&r.phase==='air'&&r.flight>.1&&!r.assisted;
  step(r,{tuck,jump:takeoff||assistTap||(n===20&&early),arms});
  if(r.points!==undefined){
   if(scoreTime===undefined){scoreTime=r.run;points=r.points}
   if(points!==r.points)throw Error('score changed');
  }
 }
 return {r,scoreTime};
}
assert.ok(Math.abs(metres(atMetres(120))-120)<.002);
let count=0;
for(let level=0;level<3;level++)for(let wind=0;wind<3;wind++)for(let profile=1;profile<=6;profile++){
 const options={level,wind,profile};
 assert.deepEqual(simulate(options),simulate(options));
 for(const when of [0,.29,.18])for(const assist of [false,true]){
  const {r,scoreTime}=simulate({...options,when,assist});
  assert.equal(r.phase,'done');
  assert.equal(r.assisted,assist);
  assert.equal(r.crash,level>0&&!assist);
  assert.equal(r.flare,r.crash?0:1);
  if(r.crash){
   assert.equal(r.style,0);
   assert.equal(r.reaction,'fall');
  }
  assert.ok(Math.abs(scoreTime-.5)<1e-8);
  assert.ok(Number.isFinite(r.points));
  count++;
 }
}
const calm=simulate().r,trim=simulate({arms:[-.4,0,-.4,0]}).r;
assert.equal(trim.reaction,'pumps');
assert.equal(calm.reaction,'pumps');
assert.equal(simulate({when:.29}).r.reaction,'salute');
const result=(points,prior=[],crash=false)=>finishReaction({points,crash},[...prior,points]);
assert.equal(result(115),'pumps');
assert.equal(result(114.9),'salute');
assert.equal(result(84.9),'head');
assert.equal(result(60,[100,120,100,120,99]),'pumps');
assert.equal(result(60,[100,120,100,120,99],true),'fall');
assert.equal(result(90,[100,110,100,110,110]),'salute'); // tie
assert.equal(result(90,[100,109,100,110,110]),'salute');
assert.equal(result(120,[60,125,60,125]),'head');
assert.equal(result(120,[60,120,60,120]),'head'); // can draw but cannot win
assert.equal(result(120.1,[60,120,60,120]),'pumps');
assert.equal(result(40,[60,120,60,120],true),'head');
assert.equal(result(115,[60,120]),'pumps'); // no override in the earlier rounds
assert.equal(simulate({when:0}).r.reaction,'head');
const early=simulate({early:true}).r;
assert.equal(calm.distance,early.distance);
assert.equal(calm.launch,early.launch);
assert.equal(calm.quality,early.quality);
assert.equal(simulate({early:true,when:0}).r.jumpAge,null);
assert.match(takeoffLabel(simulate({when:.24}).r),/ m early$/);
assert.match(takeoffLabel(simulate({when:.17}).r),/ cm late$/);
assert.equal(takeoffLabel({offset:0}),'0 cm');
assert.ok(calm.launch*3.6>=90&&calm.launch*3.6<=95);
assert.ok(calm.flight>4&&calm.flight<6);
assert.ok(trim.distance>calm.distance&&calm.distance>simulate({arms:[.75,0,.75,0]}).r.distance);
assert.ok(simulate({arms:[1,0,1,0],level:2}).r.panic);
assert.ok(simulate({arms:[0,0,.78,0]}).r.x>0);
assert.ok(simulate({arms:[.78,0,0,0]}).r.x<0);
console.log(count,'landing tests, fixed scores at 0.5 s, identical wind for paired runs');
console.log('Calm',calm.distance,'m, inward trim',trim.distance,'m');
