'use strict';
const assert = require('node:assert/strict');
const {pilot,fly,selectArea,surface,dt,separate,projection,deployCue,flareHeight} = require('./flight.js');
function advance(r,t,controls){
 for(let n=0;n<Math.round(t/dt);n++)fly(r,controls);
 return r;
}
function approach(r){
 fly(r,{open:deployCue(r),flare:r.phase==='silk'&&r.agl<flareHeight});
}
for(const ridge of [false,true]){
 selectArea(ridge);
 console.log(ridge?'Eagle’s Spine':'Devil’s Cathedral');
 for(let i=0;i<=6;i++){
 const r=pilot(0,i);
 for(let n=0;n<30000&&!r.result;n++)approach(r);
 assert.equal(r.outcome,'Soft landing');
 assert.ok(r.result.onTarget);
 console.log('Start',i,'landed',r.result.dist.toFixed(1),'m from centre');
}
const pair=[pilot(0,0,true),pilot(1,0,true)];
for(let n=0;n<30000&&!pair.every(a=>a.result);n++){
 pair.forEach(approach);
 separate(...pair);
}
assert.ok(pair.every(r=>r.result.clean&&r.result.onTarget));
assert.ok(pair[0].x-pair[1].x>8);
 }
selectArea(true);
assert.ok(surface(0,0)-surface(0,50)>120);
assert.ok(surface(0,1050)-surface(900,1050)>700);
const wide=pilot(0,1);
wide.x=4500;fly(wide);assert.ok(!wide.result);
const spinL=advance(pilot(0,1),1,{}),spinR=advance(pilot(0,1),1,{});
advance(spinL,.25,{spin:-1});advance(spinR,.25,{spin:1});
assert.ok(spinL.spin<0&&spinR.spin>0);
const closed=advance(pilot(0,1),2,{right:1}),spread=advance(pilot(0,1),2,{left:1});
assert.ok(closed.span<.9&&spread.span>1.05);
assert.ok(Math.hypot(closed.v,closed.sink)>Math.hypot(spread.v,spread.sink));
selectArea(false);
const practice=()=>pilot(0,6);
const a=advance(practice(),1,{left:1});
const b=advance(practice(),1,{right:1});
assert.ok(a.yaw>.4&&b.yaw<-.4);
assert.ok(a.sink>practice().sink);
const opening=advance(pilot(0,2),1.45,{open:true});
assert.equal(opening.phase,'opening');
advance(opening,.1,{open:true});
assert.equal(opening.phase,'silk');
const long=advance(practice(),3,{pitch:.5});
const normal=advance(practice(),3,{});
const short=advance(practice(),3,{pitch:-1});
assert.ok(projection(long).z>projection(normal).z&&projection(short).z<projection(normal).z);
const early=advance(practice(),3,{flare:true});
assert.equal(early.energy,0);
assert.ok(early.sink>normal.sink);
advance(early,5,{});
assert.equal(early.energy,1);
assert.equal(advance(practice(),40,{}).outcome,'Firm landing');
assert.equal(advance(pilot(0,5),40,{}).outcome,'Hard impact');
const dive=advance(pilot(0,2),2,{pitch:1});
const pull=advance(pilot(0,2),2,{pitch:-1});
assert.ok(dive.y<pull.y&&Math.hypot(dive.sink,dive.v)>Math.hypot(pull.sink,pull.v));
console.log('Formation, turns, deployment, approach, flare, impact and energy checks passed.');