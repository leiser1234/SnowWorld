'use strict';
const assert=require('assert');
const {tracks, zeroInput, makeSkater, advanceAll, robotInput, idealPeriod}=require('./skate.js');

const dt=1/120;

// 1. Verify all 4 events & oval geometry round-trip accuracy
assert.strictEqual(tracks.length, 4, 'Expected 4 speed skating events');
for(const tr of tracks){
 for(const off of [0.5, 2.0, 4.5]){
  for(let k=0;k<12;k++){
   const s=tr.innerLap*k/12;
   const w=tr.toWorld(s, off);
   const p=tr.project(w.x, w.z);
   assert(Math.abs(p.off-off)<0.05, `${tr.name}: off mismatch ${p.off} vs ${off}`);
  }
 }
}
console.log('1. Track geometry & projection OK');

// 2. Verify Short Track 333 complete race with rhythm strides & B-button crossovers
{
 const tr=tracks[0];
 const r=makeSkater(tr, 0, {total:1});
 r.started=true; r.speed=4.2;
 let sawHandIce=false, sawCross=false;
 for(let step=0;step<120*60&&r.finish===null;step++){
  const k=robotInput(r, tr, [r], null);
  advanceAll([r], tr, [k], dt, false);
  if(r.handIce>0.25)sawHandIce=true;
  if(r.cross>0.4)sawCross=true;
 }
 assert(r.finish!==null&&!r.dq, `Short Track 333 should finish cleanly (dq=${r.dq} ${r.dqReason})`);
 assert.strictEqual(r.lapSplits.length, tr.laps, 'Expected 3 lap splits');
 assert(r.peak*3.6>36, `Short Track peak speed too low: ${(r.peak*3.6).toFixed(1)} km/h`);
 assert(sawCross, 'Expected crossover engagement in Short Track turns');
 assert(sawHandIce, 'Expected left-hand-on-ice animation in Short Track turns');
 console.log(`2. Short Track 333 OK (${r.finish.toFixed(2)} s, peak ${(r.peak*3.6).toFixed(1)} km/h)`);
}

// 3. Verify Long Track 800 complete race, clap-skate hinge opening/snapping & lane switching
{
 const tr=tracks[2];
 const r=makeSkater(tr, 0, {total:2, lane:0});
 r.started=true; r.speed=4.5;
 let maxClap=0, clapSnaps=0, laneSwitches=0, lastLane=r.targetLane;
 for(let step=0;step<120*100&&r.finish===null;step++){
  const k=robotInput(r, tr, [r], null);
  advanceAll([r], tr, [k], dt, false);
  maxClap=Math.max(maxClap, r.clapLeft, r.clapRight);
  if(r.clapSnap)clapSnaps++;
  if(r.targetLane!==lastLane){laneSwitches++; lastLane=r.targetLane;}
 }
 assert(r.finish!==null&&!r.dq, `Long Track 800 should finish cleanly (dq=${r.dq} ${r.dqReason})`);
 assert(maxClap>0.55, `Clap skate hinge did not open enough: ${maxClap.toFixed(2)}`);
 assert(clapSnaps>=8, `Expected repeated clap-skate snaps, got ${clapSnaps}`);
 assert(laneSwitches>=2, `Expected at least 2 backstretch lane switches, got ${laneSwitches}`);
 assert.strictEqual(r.lanePenalty, 0, 'Clean Long Track run should have 0 lane penalties');
 console.log(`3. Long Track 800 OK (${r.finish.toFixed(2)} s, peak ${(r.peak*3.6).toFixed(1)} km/h, maxClap=${maxClap.toFixed(2)}, snaps=${clapSnaps})`);
}

// 4. Verify Short Track contact threshold triggers fall & DQ for aggressor
{
 const tr=tracks[0];
 const lead=makeSkater(tr, 0, {total:2});
 const rear=makeSkater(tr, 1, {total:2});
 lead.started=rear.started=true;
 // Place rear skater directly behind lead skater closing fast
 const pLead=tr.toWorld(tr.startS+4, 2.2);
 const pRear=tr.toWorld(tr.startS+3.1, 2.2);
 lead.x=pLead.x; lead.z=pLead.z; lead.a=0; lead.speed=7.0; lead.vx=0; lead.vz=7.0; lead.progress=4;
 rear.x=pRear.x; rear.z=pRear.z; rear.a=0; rear.speed=12.5; rear.vx=0; rear.vz=12.5; rear.progress=3.1;
 let dqTriggered=false, fallTriggered=false;
 for(let step=0;step<120*3;step++){
  advanceAll([lead, rear], tr, [zeroInput, zeroInput], dt, false);
  if(rear.dq){dqTriggered=true; if(rear.fall>0)fallTriggered=true; break;}
 }
 assert(dqTriggered, 'Rear-ending skater should exceed contact threshold and be DQd');
 assert(fallTriggered, 'DQd skater should fall and slide');
 assert(!lead.dq, 'Victim skater should not be DQd');
 console.log(`4. Short Track contact / fall / DQ threshold OK (${rear.dqReason})`);
}

// 5. Verify Adaptive Robot AI scales pace down for a beginner vs up for a fast human
{
 const tr=tracks[0];
 function runWithHumanSpeed(targetHumanSpeed){
  const human=makeSkater(tr, 0, {total:2});
  const bot=makeSkater(tr, 1, {total:2, bot:true, botSkill:0.5, botStyle:0});
  human.started=bot.started=true;
  human.speed=bot.speed=5.0;
  for(let step=0;step<120*12;step++){
   // Simple human driver targeting targetHumanSpeed
   const hp=tr.project(human.x, human.z);
   const hAim=tr.toWorld(hp.s+6, 1.5);
   const hErr=Math.atan2(hAim.x-human.x, hAim.z-human.z)-human.a;
   const hWrap=((hErr+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
   const per=idealPeriod(human, tr);
   const push=human.speed<targetHumanSpeed&&human.strideClock>=per*0.95;
   const hk={steer:Math.max(-1, Math.min(1, hWrap*2.5)), pushLeft:push&&human.strideSide<0, pushRight:push&&human.strideSide>0, cross:hp.turn>0, tuck:false, brake:false, look:0, tilt:0};
   const bk=robotInput(bot, tr, [human, bot], human);
   advanceAll([human, bot], tr, [hk, bk], dt, false);
  }
  return {humanProg:human.progress, botProg:bot.progress, botSpeed:bot.speed};
 }
 const slowRun=runWithHumanSpeed(8.0);
 const fastRun=runWithHumanSpeed(13.2);
 assert(fastRun.botProg>slowRun.botProg+15, `Adaptive bot should scale with human pace: slow=${slowRun.botProg.toFixed(1)}m fast=${fastRun.botProg.toFixed(1)}m`);
 console.log(`5. Adaptive robot pace OK (beginner bot=${slowRun.botProg.toFixed(1)}m vs expert bot=${fastRun.botProg.toFixed(1)}m)`);
}

console.log('ALL CHECKS PASSED');
