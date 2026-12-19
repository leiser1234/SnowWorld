'use strict';
const assert=require('node:assert/strict');
const {tracks,zeroInput,racer,advance,clearsGate}=require('./race.js');
const dt=1/120;
assert.equal(tracks.length,7);
assert.deepEqual(tracks.map(c=>c.gates.length),[39,43,36,40,19,24,23]);
assert.equal(tracks[6].name,'Knife Edge');
function checkSlalom(c){
 const lines=[];
 for(const [i,g] of c.gates.entries()){
  const prev=c.gates[i-1];
  if(prev){
   const gap=c.along(g.z)-c.along(prev.z);
   assert.ok(Math.abs(gap-(prev.combo&&g.combo?15:23.1))<.003);
  }
  if(!g.combo)continue;
  if(!prev?.combo)lines.push([]);
  lines.at(-1).push(g);
 }
 assert.equal(lines.length,2);
 for(const line of lines){
  assert.equal(line.length,5);
  const a=line[0],b=line[4];
  for(const [i,g] of line.entries()){
   assert.equal(g.lineIndex,i+1);
   const x=a.poleX+(g.z-a.z)*(b.poleX-a.poleX)/(b.z-a.z);
   assert.ok(Math.abs(g.poleX-x)<1e-6);
  }
 }
}
function terrain(c){
 let bend=0,angle=0;
 const heading=z=>Math.atan((c.center(z+1)-c.center(z-1))*.5);
 for(let z=31;z<c.length-31;z++){
  const drop=c.height(c.center(z-1),z-1)-c.height(c.center(z+1),z+1);
  angle=Math.max(angle,Math.atan(drop*.5*Math.cos(heading(z))));
  bend=Math.max(bend,Math.abs(heading(z+30)-heading(z-30)));
 }
 return {bend,angle};
}
const expert=terrain(tracks[6]);
for(const old of tracks.slice(4,6)){
 const easier=terrain(old);
 assert.ok(expert.bend>1.7*easier.bend&&expert.angle>easier.angle);
}
for(const c of tracks){
 if(c.type===0)checkSlalom(c);
 assert.equal(c.splits.length,5);
 if(c.multiple)assert.ok(Math.abs(c.distance/tracks[0].distance-c.multiple)<1e-8);
 for(const [i,g] of c.gates.entries()){
  if(c.type===0){
   assert.equal(Math.abs(g.pass),1);
   if(i)assert.equal(g.pass,-c.gates[i-1].pass);
   assert.ok(!clearsGate(g,g.poleX));
   assert.ok(!clearsGate(g,g.poleX-g.pass*.1));
   assert.ok(clearsGate(g,g.poleX+g.pass*.1));
   assert.ok(clearsGate(g,g.poleX+g.pass*8));
  }else{
   const tangent=(c.center(g.z+1)-c.center(g.z-1))*.5;
   const width=g.width/Math.hypot(1,tangent);
   assert.ok(Math.abs(width-(c.type===2?10.5:8.4))<1e-8);
   for(const s of [-1,1]){
    assert.ok(clearsGate(g,g.x+s*(g.width/2-.01)));
    assert.ok(!clearsGate(g,g.x+s*(g.width/2+.01)));
   }
  }
 }
 // Slalom in full tuck, other events at a conservative pace.
 const r=racer(c,0,false);r.speed=4.8;
 for(let n=0;r.finish===null&&n<31000;n++){
  const g=c.gates[r.next]||{x:c.center(c.length),z:c.length};
  const aim=Math.atan2(g.x-r.x,Math.max(2,g.z-r.z))-r.a-r.turn*.056;
  advance(r,c,{...zeroInput,steer:aim*4,sharp:Math.abs(aim)>.09,
   tuck:c.type===0||r.speed<(c.type===1?15:23),brake:c.type!==0&&r.speed>(c.type===1?18:28)},dt,true);
  assert.ok(!r.dq);
 }
 if(c.type===0)assert.ok(c.distance*3.6/r.clock>54 && r.peak*3.6>70);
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
  miss.z=g.z-.01;miss.x=g.pass?g.poleX-g.pass:g.x+g.width;miss.speed=9;
  advance(miss,c,zeroInput,dt,strict);
  assert.equal(miss.miss,1);assert.equal(miss.dq,strict);
 }
 console.log(c.name,c.gates.length,'gates clear,',fast.peak.toFixed(2),'m/s,',lifts,'lifts, max air',peakAir.toFixed(2),'m');
}
