'use strict';
const assert=require('node:assert/strict');
const {tracks,zeroInput,racer,advance}=require('./race.js');
const dt=1/120;
assert.equal(tracks.length,6);
for(const c of tracks){
 assert.equal(c.splits.length,5);
 if(c.type===2)assert.ok(Math.abs(c.distance/tracks[0].distance-(c.id===4?2:2.5))<1e-8);
 // A conservative line through all gates with regular steering controls.
 const r=racer(c,0,false);r.speed=4.8;
 for(let n=0;r.finish===null&&n<31000;n++){
  const g=c.gates[r.next]||{x:c.center(c.length),z:c.length};
  const aim=Math.atan2(g.x-r.x,Math.max(2,g.z-r.z))-r.a-r.turn*.056;
  advance(r,c,{...zeroInput,steer:aim*4,sharp:Math.abs(aim)>.09,
   tuck:r.speed<[11,15,23][c.type],brake:r.speed>[13,18,28][c.type]},dt,true);
  assert.ok(!r.dq);
 }
 assert.equal(r.next,c.gates.length);
 assert.equal(r.splits.length,5);
 assert.ok(r.finish>r.splits[4]);
 assert.ok(r.splits.every((t,i)=>t>(r.splits[i-1]||0)));
 // Probe terrain along the centerline at full tuck, with no jump input.
 const fast=racer(c,0,false);fast.speed=5;
 let peakAir=0,lifts=0,prev=0;
 for(let n=0;fast.finish===null&&n<23000;n++){
  fast.a=Math.atan((c.center(fast.z+6)-fast.x)/6);fast.turn=0;
  advance(fast,c,{...zeroInput,tuck:true},dt,false);
  peakAir=Math.max(peakAir,fast.air);
  if(prev<=.15&&fast.air>.15)lifts++;
  prev=fast.air;
 }
 assert.ok(lifts>=1&&fast.finish);
 assert.ok(fast.peak*3.6<=c.ski.limit+.001);
 if(c.type===2)assert.ok(fast.peak*3.6>169.99&&lifts>=2);
 assert.equal(fast.finish,fast.clock+fast.miss*2);
 for(const strict of [true,false]){
  const miss=racer(c,0,false),g=c.gates[0];
  miss.z=g.z-.01;miss.x=g.x+g.width;miss.speed=9;
  advance(miss,c,zeroInput,dt,strict);
  assert.equal(miss.miss,1);assert.equal(miss.dq,strict);
 }
 console.log(c.name,c.gates.length,'gates clear,',fast.peak.toFixed(2),'m/s,',lifts,'lifts, max air',peakAir.toFixed(2),'m');
}
