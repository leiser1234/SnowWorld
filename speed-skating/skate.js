'use strict';
const PI=Math.PI, tau=2*PI, {sin,cos,exp,hypot,atan,atan2,abs,sqrt}=Math;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,k)=>a+(b-a)*k;
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const wrapAngle=a=>((a+PI)%tau+tau)%tau-PI;

// Track disciplines: 0 = Short Track (111.12 m indoor rink), 1 = Long Track (400 m alpine oval)
const disciplines=[
 {
  name:'Short track', indoor:true,
  straight:28.85, radius:8.0, width:6.5, laneWidth:6.5,
  lapNominal:111.12, maxSpeed:14.4, // ~51.8 km/h
  strideBase:0.43, pushPower:3.35, drag:0.0046, baseFriction:0.18,
  turnRate:2.05, crossBonus:0.72, gripBase:7.2, crossGrip:8.5,
  clapSkate:false, color:0xff4931
 },
 {
  name:'Long track', indoor:false,
  straight:110.5, radius:25.0, width:9.5, laneWidth:4.0,
  lapNominal:400.0, maxSpeed:16.2, // ~58.3 km/h
  strideBase:0.57, pushPower:3.65, drag:0.0033, baseFriction:0.125,
  turnRate:1.38, crossBonus:0.58, gripBase:6.2, crossGrip:6.8,
  clapSkate:true, color:0x00afae
 }
];

const events=[
 {id:0, name:'Short Track 333', type:0, laps:3, distance:333, desc:'3-lap indoor sprint · tight pack & crossovers'},
 {id:1, name:'Short Track 666', type:0, laps:6, distance:666, desc:'6-lap indoor heat · traffic, passing & stamina'},
 {id:2, name:'Long Track 800',  type:1, laps:2, distance:800, desc:'2-lap alpine oval · clap skates & lane switch'},
 {id:3, name:'Long Track 1600', type:1, laps:4, distance:1600, desc:'4-lap distance run · rhythm, tuck & endurance'}
];

function makeEvent(id){
 const e=events[id], d=disciplines[e.type];
 const S=d.straight, R=d.radius, halfS=S/2, arcLen=PI*R;
 const innerLap=2*S+2*arcLen;

 // Map (s along inner perimeter, off outward from inner line) -> world (x, z, heading)
 // Counter-clockwise oval: Finish straight at x = -(R+off) heading +Z (angle 0).
 function toWorld(s, off){
  const u=((s%innerLap)+innerLap)%innerLap;
  const r=R+off;
  if(u<S){
   return {x:-r, z:-halfS+u, a:0, turn:0, section:0};
  }else if(u<S+arcLen){
   const th=(u-S)/R;
   return {x:-r*cos(th), z:halfS+r*sin(th), a:th, turn:1, section:1};
  }else if(u<2*S+arcLen){
   const w=u-(S+arcLen);
   return {x:r, z:halfS-w, a:PI, turn:0, section:2};
  }else{
   const th=(u-(2*S+arcLen))/R;
   return {x:r*cos(th), z:-halfS-r*sin(th), a:PI+th, turn:1, section:3};
  }
 }

 // Project world (x, z) -> {s, off, tangent, curv, turn, section}
 function project(x, z){
  if(z>halfS){
   const dz=z-halfS, r=hypot(x, dz), th=atan2(dz, -x);
   return {s:S+th*R, off:r-R, tangent:th, curv:1/Math.max(2, r), turn:1, section:1};
  }
  if(z<-halfS){
   const dz=z+halfS, r=hypot(x, dz), th=atan2(-dz, x);
   return {s:2*S+arcLen+th*R, off:r-R, tangent:PI+th, curv:1/Math.max(2, r), turn:1, section:3};
  }
  if(x<=0){
   return {s:z+halfS, off:-x-R, tangent:0, curv:0, turn:0, section:0};
  }
  return {s:S+arcLen+(halfS-z), off:x-R, tangent:PI, curv:0, turn:0, section:2};
 }

 // Start/finish line is at the middle of the finish straight (s = halfS, z = 0)
 const startS=halfS;
 return {
  ...e, spec:d, S, R, halfS, arcLen, innerLap, startS,
  toWorld, project
 };
}

const tracks=events.map((_, i)=>makeEvent(i));

const zeroInput={
 steer:0, pushLeft:false, pushRight:false, cross:false, tuck:false, brake:false, look:0, tilt:0
};

function makeSkater(track, index, opts={}){
 const isLong=track.type===1;
 const isBot=!!opts.bot;
 const lane=opts.lane ?? (isLong ? (index%2) : 0);
 // Starting grid positions just behind z = 0 (startS)
 let startOff, backOffset;
 if(isLong){
  startOff=lane===0 ? 2.0 : 6.0;
  backOffset=0;
 }else{
  // Short track: staggered side-by-side on the start line
  const count=opts.total||1;
  const spacing=Math.min(1.25, 4.2/Math.max(1, count));
  const centerOff=2.2;
  startOff=clamp(centerOff+(index-(count-1)/2)*spacing, 0.9, 5.2);
  backOffset=0;
 }
 const pos=track.toWorld(track.startS-backOffset, startOff);
 return {
  index, bot:isBot, botSkill:opts.botSkill ?? 1.0, botStyle:opts.botStyle ?? 0,
  name:opts.name || (isBot ? 'Bot '+(index) : 'P'+(index+1)),
  x:pos.x, y:0, z:pos.z, a:pos.a, yaw:pos.a, tilt:0,
  vx:0, vz:0, speed:0, peak:0, turn:0, lean:0, slip:0,
  tuck:0, brake:0, cross:0, crossPhase:0, handIce:0,
  // Rhythm stride state
  strideSide:1, // next expected foot: -1 left, +1 right
  lastFoot:0,   // foot that last pushed (-1 or +1)
  strideClock:0.6, stridePhase:1, strideDuration:track.spec.strideBase,
  strideQuality:0, streak:0, cadenceLabel:'', cadenceUntil:0,
  // Clap skate state (0 = closed, 1 = full heel lift)
  clapLeft:0, clapRight:0, clapSnap:false,
  // Stamina (0..1)
  stamina:1,
  // Progress & laps
  s:track.startS, off:startOff, prevS:track.startS,
  progress:0, totalDist:track.innerLap*track.laps,
  lap:0, lapSplits:[], finish:null, clock:0, started:false,
  // Rules: Short Track contact/fall/DQ & Long Track lane switching
  contactHeat:0, contactFlash:0, fall:0, fallVx:0, fallVz:0, fallSpin:0,
  dq:false, dqReason:'', cutWarnings:0, cutCooldown:0,
  // Long track lanes (0 = inner, 1 = outer)
  lane, targetLane:lane, switchedThisLap:false, lanePenalty:0, laneWarn:0, laneCue:'',
  // Visual helpers
  trail:[], drawn:0, notice:null, lastNotice:null,
  free:!!opts.free, soundEvents:[]
 };
}

const elapsed=r=>r.clock+r.lanePenalty*2;

function idealPeriod(r, track){
 const sp=track.spec;
 const speedRatio=clamp(r.speed/sp.maxSpeed);
 // Faster speed = slightly quicker cadence on short track, longer glide on long track
 return sp.strideBase*(track.type===0 ? mix(1.08, 0.86, speedRatio) : mix(0.88, 1.14, speedRatio));
}

function advanceSkater(r, track, k, dt, strict, others){
 const sp=track.spec;
 r.clapSnap=false;
 r.soundEvents.length=0;
 r.contactFlash=Math.max(0, r.contactFlash-dt);
 r.cutCooldown=Math.max(0, r.cutCooldown-dt);
 r.laneWarn=Math.max(0, r.laneWarn-dt);

 const step=(v, target, rate)=>mix(v, target, 1-exp(-dt*rate));

 // Finished cooldown glide
 if(r.finish!==null){
  const proj=track.project(r.x, r.z);
  r.speed=Math.max(0, r.speed-dt*(3.6+r.speed*0.24));
  r.a=r.a+wrapAngle(proj.tangent-r.a)*(1-exp(-dt*3.5));
  r.vx=sin(r.a)*r.speed; r.vz=cos(r.a)*r.speed;
  r.x+=r.vx*dt; r.z+=r.vz*dt;
  r.lean=step(r.lean, 0, 5); r.tuck=step(r.tuck, 0, 5);
  r.cross=step(r.cross, 0, 6); r.handIce=step(r.handIce, 0, 6);
  r.clapLeft=step(r.clapLeft, 0, 12); r.clapRight=step(r.clapRight, 0, 12);
  r.yaw=r.yaw+wrapAngle(r.a-r.yaw)*(1-exp(-dt*4));
  return;
 }

 // Fallen / sliding out after wipeout
 if(r.fall>0){
  r.fall=Math.max(0, r.fall-dt);
  r.fallVx*=exp(-dt*1.9);
  r.fallVz*=exp(-dt*1.9);
  r.x+=r.fallVx*dt;
  r.z+=r.fallVz*dt;
  r.speed=hypot(r.fallVx, r.fallVz);
  // Keep inside outer boards
  const p=track.project(r.x, r.z);
  const maxOff=sp.width-0.45;
  if(p.off>maxOff){
   const clamped=track.toWorld(p.s, maxOff);
   r.x=clamped.x; r.z=clamped.z;
   r.fallVx*=0.35; r.fallVz*=0.35;
  }
  r.tuck=0; r.cross=0; r.handIce=0;
  r.clapLeft=step(r.clapLeft, 0, 10); r.clapRight=step(r.clapRight, 0, 10);
  if(!r.dq){
   r.clock+=dt;
   if(r.fall===0){
    // Recover onto skates at low speed
    const p2=track.project(r.x, r.z);
    r.a=p2.tangent; r.speed=2.2; r.contactHeat=0;
   }
  }
  return;
 }

 if(r.dq)return;
 if(!r.started)return;

 const steer=clamp(k.steer, -1, 1);
 r.tuck=step(r.tuck, +!!(k.tuck&&!k.brake), 8);
 r.brake=step(r.brake, +!!k.brake, 10);

 const proj=track.project(r.x, r.z);
 const inTurn=proj.turn>0;

 // Crossover button (B): amplifies turning & corner drive
 const crossActive=!!(k.cross&&!k.brake&&r.speed>1.8&&(inTurn||abs(steer)>0.12));
 r.cross=step(r.cross, +crossActive, 10);
 if(r.cross>0.15){
  const crossRate=(track.type===0 ? 2.55 : 1.95)*(0.65+0.45*clamp(r.speed/sp.maxSpeed));
  r.crossPhase=(r.crossPhase+dt*crossRate)%1;
 }

 // Stride clock & push handling (ZL = left foot -1, ZR = right foot +1)
 r.strideClock+=dt;
 const period=idealPeriod(r, track);
 const prevPhase=r.stridePhase;
 r.stridePhase=clamp(r.strideClock/Math.max(0.22, r.strideDuration), 0, 1);

 // Clap skate hinge animation & snap sound on Long Track
 if(sp.clapSkate){
  const isLeft=r.lastFoot<0, isRight=r.lastFoot>0;
  // Heel lifts cleanly during the late push-off (phase 0.45..0.88), then snaps shut at 0.88..0.96
  const openCurve=r.stridePhase>0.42&&r.stridePhase<0.90
   ? smooth((r.stridePhase-0.42)/0.28)*(1-smooth((r.stridePhase-0.82)/0.08))
   : 0;
  const targetL=isLeft ? openCurve : (r.cross>0.35 ? 0.55*Math.max(0, sin(r.crossPhase*tau)) : 0);
  const targetR=isRight ? openCurve : (r.cross>0.35 ? 0.55*Math.max(0, -sin(r.crossPhase*tau)) : 0);
  const prevL=r.clapLeft, prevR=r.clapRight;
  r.clapLeft=step(r.clapLeft, targetL, targetL>r.clapLeft ? 16 : 26);
  r.clapRight=step(r.clapRight, targetR, targetR>r.clapRight ? 16 : 26);
  if((prevPhase<0.86&&r.stridePhase>=0.86&&(prevL>0.25||prevR>0.25))){
   r.clapSnap=true;
   r.soundEvents.push('clap');
  }
 }else{
  r.clapLeft=0; r.clapRight=0;
 }

 // Evaluate push tap
 const pushReq=k.pushLeft&&!k.pushRight ? -1 : k.pushRight&&!k.pushLeft ? 1 : (k.pushLeft&&k.pushRight ? r.strideSide : 0);
 if(pushReq!==0&&!k.brake){
  const ratio=r.strideClock/period;
  const correctFoot=(pushReq===r.strideSide)||r.speed<2.5;
  let quality=0.5, label='';
  if(!correctFoot&&r.speed>=2.5){
   quality=0.42; label='Alternate L/R'; r.streak=0;
  }else if(ratio<0.52&&r.speed>3.5){
   quality=0.38; label='Too early'; r.streak=0;
  }else if(ratio>=0.68&&ratio<=1.22){
   quality=1.0; label=r.streak>=2?'Perfect ×'+(r.streak+1):'Perfect'; r.streak=Math.min(12, r.streak+1);
  }else if(ratio>=0.52&&ratio<0.68){
   quality=0.78; label='Good'; r.streak=Math.min(12, r.streak+1);
  }else{
   quality=0.82; label='Strong'; r.streak=Math.max(0, r.streak-1);
  }

  // Fatigue reduces push power slightly when stamina is low
  const fatigue=mix(0.68, 1.0, smooth(r.stamina/0.35));
  const streakBonus=1+0.022*Math.min(6, r.streak);
  const crossBoost=1+0.14*r.cross;
  const clapBonus=sp.clapSkate ? 1.06 : 1.0;
  // Diminishing acceleration near top speed so rhythm is needed to hold max speed
  const headRoom=clamp(1.15-0.68*(r.speed/sp.maxSpeed), 0.28, 1.15);
  const boost=sp.pushPower*quality*fatigue*streakBonus*crossBoost*clapBonus*headRoom;

  r.speed=Math.min(sp.maxSpeed*(1+0.03*Math.min(4, r.streak)/4), r.speed+boost);
  r.lastFoot=pushReq;
  r.strideSide=-pushReq;
  r.strideClock=0;
  r.stridePhase=0;
  r.strideDuration=period;
  r.strideQuality=quality;
  r.cadenceLabel=label;
  r.cadenceUntil=r.clock+0.75;

  // Stamina cost: clean rhythm is efficient; spamming burns stamina fast
  const cost=(track.type===0 ? 0.044 : 0.034)*(quality<0.55 ? 1.75 : mix(1.0, 0.72, quality));
  r.stamina=clamp(r.stamina-cost, 0, 1);
  r.soundEvents.push(quality>=0.95 ? 'pushGood' : 'push');
 }

 // Gentle crossover corner propulsion when holding B + steering in a turn
 if(r.cross>0.4&&inTurn&&!k.brake){
  const cornerDrive=(track.type===0 ? 1.35 : 0.95)*r.cross*clamp(r.speed/6);
  r.speed=Math.min(sp.maxSpeed, r.speed+cornerDrive*dt);
  r.stamina=clamp(r.stamina-dt*0.022, 0, 1);
 }

 // Stamina recovery during glide / tuck
 const recoverRate=(r.tuck>0.4 ? 0.072 : 0.048)*(r.strideClock>period*0.7 ? 1.25 : 0.7);
 r.stamina=clamp(r.stamina+dt*recoverRate, 0, 1);

 // Drafting behind another skater within 5.5 m ahead in the same corridor
 let draft=0;
 if(others&&others.length>1&&r.speed>5){
  for(const o of others){
   if(o===r||o.dq||o.fall>0)continue;
   const dx=o.x-r.x, dz=o.z-r.z, dist=hypot(dx, dz);
   if(dist>0.9&&dist<5.8){
    const fx=sin(r.a), fz=cos(r.a);
    const ahead=dx*fx+dz*fz;
    const lat=abs(dx*fz-dz*fx);
    if(ahead>0.8&&lat<1.05){
     draft=Math.max(draft, (1-dist/5.8)*(1-lat/1.05));
    }
   }
  }
 }

 // Steering & lean physics
 // In a turn, steering left (steer > 0) turns counter-clockwise.
 const speedFactor=clamp(r.speed/3.2, 0.25, 1.0);
 const baseTurn=sp.turnRate*(1+sp.crossBonus*r.cross)*(1-0.16*r.tuck)*speedFactor;
 const targetTurn=steer*baseTurn;
 r.turn=step(r.turn, targetTurn, 12+10*r.cross);
 r.a=wrapAngle(r.a+r.turn*dt);

 // Lean angle for animation & edge grip (turns lean strongly left)
 const centripetalLean=clamp((r.turn*r.speed)/14.5, -1.15, 1.15);
 r.lean=step(r.lean, clamp(steer*0.55+centripetalLean*0.75, -1.25, 1.25), 8);

 // Short Track left-hand-on-ice in deep left turns
 if(track.type===0){
  const wantHand=inTurn&&r.lean>0.42&&r.speed>6.5 ? clamp((r.lean-0.38)/0.52) : 0;
  r.handIce=step(r.handIce, wantHand, 9);
 }else{
  r.handIce=step(r.handIce, 0, 9);
 }

 // Drag, ice friction, carving scrub & braking
 const aeroDrag=sp.drag*r.speed*r.speed*(1-0.34*r.tuck)*(1-0.28*draft);
 const carveScrub=(abs(r.turn)*r.speed)*(r.cross>0.4 ? 0.018 : 0.055);
 const brakeDecel=r.brake*(7.5+0.42*r.speed);
 const totalLoss=sp.baseFriction+aeroDrag+carveScrub+brakeDecel;
 r.speed=Math.max(0, r.speed-totalLoss*dt);
 r.peak=Math.max(r.peak, r.speed);

 // Velocity with slight lateral edge slip on fast corners without crossover
 const fx=sin(r.a), fz=cos(r.a);
 const grip=sp.gripBase+sp.crossGrip*r.cross+4*r.brake;
 const desiredVx=fx*r.speed, desiredVz=fz*r.speed;
 if(r.speed<0.2){
  r.vx=desiredVx; r.vz=desiredVz;
 }else{
  const blend=1-exp(-dt*grip);
  r.vx=mix(r.vx, desiredVx, blend);
  r.vz=mix(r.vz, desiredVz, blend);
  // Keep speed magnitude aligned with ice glide
  const vmag=hypot(r.vx, r.vz);
  if(vmag>0.01){r.vx*=r.speed/vmag; r.vz*=r.speed/vmag;}
 }

 r.x+=r.vx*dt;
 r.z+=r.vz*dt;

 // Project onto oval & enforce boundaries
 const p=track.project(r.x, r.z);
 const maxOff=sp.width-0.42;
 const minOff=track.type===0 ? -0.45 : -0.35;

 // Outer padded wall collision
 if(p.off>maxOff){
  const clamped=track.toWorld(p.s, maxOff);
  r.x=clamped.x; r.z=clamped.z;
  const hitAngle=abs(wrapAngle(r.a-p.tangent));
  r.speed*=clamp(1-0.38*hitAngle, 0.42, 0.92);
  r.a=wrapAngle(mix(r.a, p.tangent, 0.55));
  r.vx=sin(r.a)*r.speed; r.vz=cos(r.a)*r.speed;
  if(hitAngle>0.45)r.soundEvents.push('bump');
 }

 // Inner boundary / apex blocks
 if(p.off<minOff){
  const clamped=track.toWorld(p.s, minOff);
  r.x=clamped.x; r.z=clamped.z;
  r.a=wrapAngle(mix(r.a, p.tangent, 0.5));
  r.speed*=0.82;
  r.vx=sin(r.a)*r.speed; r.vz=cos(r.a)*r.speed;
  if(track.type===0&&p.turn&&!r.free&&r.cutCooldown<=0){
   r.cutWarnings++;
   r.cutCooldown=2.2;
   r.soundEvents.push('bump');
   if(strict||r.cutWarnings>=2){
    triggerFall(r, p.tangent, 0.65, true, 'Cut inside corner blocks');
    return;
   }
  }
 }

 // Update lap progress
 const pNow=track.project(r.x, r.z);
 r.off=pNow.off;
 let ds=pNow.s-r.prevS;
 if(ds<-track.innerLap*0.5)ds+=track.innerLap;
 if(ds>track.innerLap*0.5)ds-=track.innerLap;
 // Ignore tiny backwards drift before crossing start
 const oldProg=r.progress;
 r.progress=Math.max(0, r.progress+ds);
 r.prevS=pNow.s;
 r.s=pNow.s;

 // Long track authentic backstretch lane switching
 if(track.type===1&&!r.free){
  // Section 2 is the backstretch. Trigger lane switch once per lap on backstretch entry.
  if(pNow.section===2&&!r.switchedThisLap){
   r.targetLane=1-r.targetLane;
   r.switchedThisLap=true;
   r.laneCue=r.targetLane===1 ? 'SWITCH TO OUTER →' : '← SWITCH TO INNER';
  }
  if(pNow.section===0){
   r.switchedThisLap=false;
   r.laneCue='';
  }
  const actualLane=pNow.off<sp.laneWidth ? 0 : 1;
  r.lane=actualLane;
  // Clear cue once skater is in their target lane
  if(pNow.section===2&&actualLane===r.targetLane)r.laneCue='Lane OK';
  // Enforce lane outside the backstretch crossing zone
  if(pNow.section!==2&&actualLane!==r.targetLane&&r.progress>45){
   const distIntoSection=pNow.section===3 ? (pNow.s-(2*track.S+track.arcLen)) : pNow.section===1 ? (pNow.s-track.S) : pNow.s;
   if(distIntoSection>14&&r.laneWarn<=0){
    r.laneWarn=2.6;
    if(strict){
     r.dq=true; r.dqReason='Wrong lane'; r.soundEvents.push('dq');
     return;
    }else{
     r.lanePenalty++;
     r.soundEvents.push('warn');
    }
   }
  }
 }

 // Decay Short Track contact heat smoothly when skating clean
 r.contactHeat=Math.max(0, r.contactHeat-dt*0.42);

 // Camera look smoothing
 const camTarget=wrapAngle(pNow.tangent+k.look*1.1);
 r.yaw=wrapAngle(r.yaw+wrapAngle(camTarget-r.yaw)*(1-exp(-dt*5.5)));
 r.tilt=step(r.tilt, k.tilt*0.32, 6);

 // Lap crossings & finish
 const newLap=Math.floor(r.progress/track.innerLap);
 if(!r.free&&newLap>r.lap){
  for(let l=r.lap+1;l<=Math.min(newLap, track.laps);l++){
   const targetDist=l*track.innerLap;
   const frac=clamp((targetDist-oldProg)/Math.max(1e-6, r.progress-oldProg));
   const crossTime=r.clock+dt*frac;
   r.lapSplits.push(crossTime+r.lanePenalty*2);
   if(l===track.laps){
    r.clock=crossTime;
    r.finish=elapsed(r);
    r.lap=track.laps;
    r.soundEvents.push('finish');
    return;
   }else{
    r.soundEvents.push(l===track.laps-1 ? 'bell' : 'lap');
   }
  }
  r.lap=newLap;
 }
 r.clock+=dt;
}

function triggerFall(r, tangent, slideFactor, isDQ, reason){
 r.fall=isDQ ? 3.5 : 1.75;
 const speed=Math.max(5.5, r.speed*slideFactor);
 // Slide tangentially outward toward the padded boards
 const outX=-cos(tangent), outZ=sin(tangent);
 r.fallVx=sin(tangent)*speed*0.78+outX*speed*0.58;
 r.fallVz=cos(tangent)*speed*0.78+outZ*speed*0.58;
 r.fallSpin=1;
 r.speed=speed;
 r.contactHeat=0;
 r.soundEvents.push(isDQ ? 'dq' : 'fall');
 if(isDQ){
  r.dq=true;
  r.dqReason=reason||'Illegal contact';
 }
}

// Pairwise Short Track contact, stability threshold, fall & DQ resolution
function resolveContacts(skaters, track, dt, strict){
 if(track.type!==0)return;
 const minDist=0.92;
 for(let i=0;i<skaters.length;i++){
  const a=skaters[i];
  if(a.dq||a.fall>0||a.finish!==null||!a.started)continue;
  for(let j=i+1;j<skaters.length;j++){
   const b=skaters[j];
   if(b.dq||b.fall>0||b.finish!==null||!b.started)continue;
   const dx=b.x-a.x, dz=b.z-a.z;
   const dist=hypot(dx, dz);
   if(dist>=minDist||dist<1e-5)continue;

   const nx=dx/dist, nz=dz/dist;
   const overlap=minDist-dist;

   // Push apart gently so skaters don't pass through each other
   const sep=overlap*0.52;
   a.x-=nx*sep; a.z-=nz*sep;
   b.x+=nx*sep; b.z+=nz*sep;

   // Relative velocity along collision normal (positive = closing in)
   const rvx=a.vx-b.vx, rvz=a.vz-b.vz;
   const closing=Math.max(0, rvx*nx+rvz*nz);

   // Light rubbing slows both slightly
   const rubSlow=1-clamp(0.45*dt+0.025*closing, 0, 0.14);
   a.speed*=rubSlow; b.speed*=rubSlow;
   a.contactFlash=0.35; b.contactFlash=0.35;

   // Determine who initiated contact (aggressor vs victim):
   // 1. Rear-ender (behind in progress and closing from behind)
   // 2. Skater moving harder toward the other skater's body
   const aToward=a.vx*nx+a.vz*nz;
   const bToward=-(b.vx*nx+b.vz*nz);
   const aBehind=a.progress<b.progress-0.25;
   const bBehind=b.progress<a.progress-0.25;

   // Build contact heat: heavy impacts spike immediately, sustained rubbing builds steadily
   const baseHeat=(strict ? 2.1 : 1.45)*dt+(closing>1.2 ? (closing-1.0)*(strict ? 0.36 : 0.24) : 0);
   const aShare=aBehind ? 1.45 : bBehind ? 0.55 : (aToward>=bToward ? 1.25 : 0.75);
   const bShare=bBehind ? 1.45 : aBehind ? 0.55 : (bToward>aToward ? 1.25 : 0.75);

   a.contactHeat+=baseHeat*aShare;
   b.contactHeat+=baseHeat*bShare;

   if(closing>0.9){
    a.soundEvents.push('bump');
    b.soundEvents.push('bump');
   }

   // Threshold check: aggressor falls & is DQd; bumped opponent stumbles
   const threshold=1.0;
   if(a.contactHeat>=threshold||b.contactHeat>=threshold){
    const aFault=a.contactHeat>=b.contactHeat;
    const aggressor=aFault ? a : b;
    const victim=aFault ? b : a;
    const pAgg=track.project(aggressor.x, aggressor.z);
    const pVic=track.project(victim.x, victim.z);
    const reason=(aggressor.progress<victim.progress-0.2) ? 'Rear contact · DQ' : 'Illegal cut-in · DQ';
    triggerFall(aggressor, pAgg.tangent, 0.92, true, reason);
    // Victim also loses momentum (or tumbles briefly if slammed very hard)
    if(closing>3.0){
     triggerFall(victim, pVic.tangent, 0.72, false, '');
    }else{
     victim.speed*=0.72;
     victim.contactHeat=0;
     victim.soundEvents.push('bump');
    }
   }
  }
 }
}

// Adaptive Robot AI that follows human pace & skill smoothly
function robotInput(r, track, skaters, human){
 if(r.dq||r.fall>0||r.finish!==null)return zeroInput;
 const sp=track.spec;
 const p=track.project(r.x, r.z);

 // Choose target offset on the track
 let targetOff;
 if(track.type===1){
  // Long track: skate cleanly in target lane center
  targetOff=r.targetLane===0 ? 2.0 : 6.0;
 }else{
  // Short track: tight apex on turns, slight swing on straights, plus obstacle avoidance
  const lanePref=0.75+0.45*r.botStyle;
  targetOff=p.turn ? lanePref : lanePref+0.55;
  // Avoid nearby skaters ahead so bots don't unfairly ram the player
  for(const o of skaters){
   if(o===r||o.dq||o.fall>0)continue;
   const dx=o.x-r.x, dz=o.z-r.z, dist=hypot(dx, dz);
   if(dist<3.6){
    const ahead=(o.progress-r.progress);
    if(ahead>-0.4&&ahead<3.2){
     const oProj=track.project(o.x, o.z);
     if(abs(oProj.off-targetOff)<1.25){
      targetOff=oProj.off<3.2 ? oProj.off+1.45 : Math.max(0.75, oProj.off-1.35);
     }
    }
   }
  }
  targetOff=clamp(targetOff, 0.65, sp.width-1.1);
 }

 // Look ahead along the track
 const lookDist=track.type===0 ? 6.5 : 14.0;
 const aim=track.toWorld(p.s+lookDist, targetOff);
 const desiredAngle=atan2(aim.x-r.x, aim.z-r.z);
 const err=wrapAngle(desiredAngle-r.a);
 const steer=clamp(err*2.4, -1, 1);

 // Adaptive pace matching: scale target speed toward human player's rolling speed
 let targetSpeed=sp.maxSpeed*0.86;
 if(human&&!human.dq){
  // Estimate human's pace (blend current speed and average speed so bots feel organic)
  const avgHuman=human.clock>1.5 ? human.progress/human.clock : human.speed;
  const humanPace=Math.max(7.2, mix(avgHuman, human.speed, 0.45));
  const gap=r.progress-human.progress; // positive = bot is ahead
  // Rubber-band gently so beginners stay in the mix and experts get a fight
  const rubber=clamp(-gap*(track.type===0 ? 0.14 : 0.055), -1.6, 1.5);
  const personality=mix(0.95, 1.05, r.botSkill);
  targetSpeed=clamp(humanPace*personality+rubber, sp.maxSpeed*0.48, sp.maxSpeed*0.97);
 }

 const period=idealPeriod(r, track);
 const wantPush=r.speed<targetSpeed&&r.strideClock>=period*(0.92+0.12*(1-r.botSkill));
 const pushLeft=wantPush&&r.strideSide<0;
 const pushRight=wantPush&&r.strideSide>0;
 const cross=p.turn&&r.speed>6.0&&abs(err)>0.06;
 const tuck=!p.turn&&r.speed>targetSpeed*0.94;

 return {steer, pushLeft, pushRight, cross, tuck, brake:false, look:0, tilt:0};
}

function advanceAll(skaters, track, inputs, dt, strict){
 for(let i=0;i<skaters.length;i++){
  advanceSkater(skaters[i], track, inputs[i]||zeroInput, dt, strict, skaters);
 }
 resolveContacts(skaters, track, dt, strict);
}

if(typeof module!=='undefined'){
 module.exports={tracks, disciplines, zeroInput, makeSkater, advanceSkater, resolveContacts, advanceAll, robotInput, elapsed, idealPeriod};
}
