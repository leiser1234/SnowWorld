'use strict';
const assert=require('node:assert/strict'),M=require('./moguls.js');
function drive(hard,play){
  const p=M.create(0,hard);
  for(let i=0;i<5000&&!p.end;i++){
    const k=M.bends[p.turn],d=k?k.d-p.d:Infinity;
    const controls={left:d<.65&&k.dir<0,right:d<.65&&k.dir>0,a:!p.armed&&M.lips[p.next]-p.d<3};
    M.step(p,play(p,controls));
    assert.ok(Number.isFinite(p.d+M.height(p)+p.speed+p.x));
  }
  assert.ok(p.end);return p;
}
const safe=drive(false,()=>({}));
assert.equal(safe.end,'finish');assert.equal(safe.jumps.length,2);
assert.equal(safe.hits,0);assert.equal(M.airScore(safe),0);
const crash=drive(true,(_,c)=>c);
assert.equal(crash.end,'crash');assert.equal(crash.jumps.length,1);
const late=drive(true,(p,c)=>p.air?{a:p.air.duration-p.air.t<.11}:c);
assert.equal(late.end,'crash');assert.equal(late.msg,'Late landing');
const land=drive(true,(p,c)=>p.air?{y:1,l:true,ry:-1,a:p.air.t>.98}:c);
assert.equal(land.end,'finish');assert.equal(land.jumps.length,2);
assert.equal(land.hits,M.bends.length);assert.equal(land.chain,M.bends.length);
assert.ok(land.time<safe.time);assert.equal(M.turns(land),50);
assert.match(land.jumps[0].name,/Backflip.*Spread eagle.*Left grab/);
assert.ok(land.jumps[1].repeat && land.jumps[1].score<land.jumps[0].score);
const combo=drive(false,(p,c)=>p.air?(p.next===1?{x:1,rx:1,zl:true,l:true,r:true}:{y:-1,zl:true,zr:true}):c);
assert.match(combo.jumps[0].name,/Cork.*720.*twister.*Double grab/);
assert.match(combo.jumps[1].name,/Front flip.*Cross/);
assert.ok(M.airScore(combo)<=25 && M.airScore(combo)>10);
assert.equal(M.rating(combo,combo.time).speed,25);
assert.equal(M.rating(combo,combo.time-1).speed,22);
assert.equal(M.rating(crash,land.time).total,0);
const bot=drive(true,M.rival);assert.equal(bot.end,'finish');
for(const p of [safe,land,combo,bot]){
  assert.ok(p.time>19&&p.time<32);assert.ok(M.rating(p,0).total<=100);
  assert.ok(p.jumps.length===2);
}
console.log('Moguls checks passed. Clean run',land.time.toFixed(2),'s, unattended',safe.time.toFixed(2),'s, CPU',bot.time.toFixed(2),'s.');
