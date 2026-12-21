'use strict';
const skaterPalette=[
 {suit:red,      accent:yellow, helmet:white,    label:'01'}, // P1 (matches SnowWorld Racing)
 {suit:0x0078ea, accent:teal,   helmet:white,    label:'02'}, // P2 (matches SnowWorld Racing)
 {suit:0x0db890, accent:0xffe066, helmet:0xdff7ff, label:'03'}, // Bot 2
 {suit:0x7e48f0, accent:0xff7755, helmet:0xf4ebff, label:'04'}  // Bot 3
];

const skaters3D=[0, 1, 2, 3].map(makeSkaterRig);

function makeSkaterRig(i){
 const pal=skaterPalette[i%skaterPalette.length];
 const dark=0x112138;
 const root=group(scene);
 const body=group(root);
 const head=group(body, 0, 0.72, 0.045);

 // Head / helmet (goggles + aero shell)
 ball(head, dark, 0, 0, 0, 0.19, 0.20, 0.195);
 ball(head, pal.helmet, 0, 0.068, -0.005, 0.208, 0.185, 0.228);
 ball(head, pal.accent, 0, 0.105, -0.01, 0.052, 0.155, 0.232);
 // Racing visor / goggles
 ball(head, 0x1fc8ee, 0, 0.032, 0.175, 0.185, 0.082, 0.088);
 box(head, dark, 0, 0.052, 0.14, 0.35, 0.072, 0.14);

 // Skinsuit torso
 ball(body, pal.suit, 0, 0.28, 0, 0.255, 0.365, 0.172);
 ball(body, dark, 0, 0.025, 0, 0.242, 0.148, 0.168);
 ball(body, white, 0, 0.35, 0.01, 0.264, 0.195, 0.178);
 // Back number plate
 const bib=banner(body, pal.label, 0, 0.33, -0.185, 0.25, 0.18, '#f4faff', '#10264a');
 bib.rotation.y=PI;

 // Long-track inner/outer lane armband on right upper arm (updated dynamically)
 const armbandMat=new T.MeshLambertMaterial({color:white});

 const legs=[], arms=[];
 for(const s of [-1, 1]){
  // Leg segments in root space
  const thigh=tube(root, dark, 0, 0, 0, 0.115, 1);
  const knee=ball(root, dark, 0, 0, 0, 0.118, 0.12, 0.12);
  const shin=tube(root, pal.suit, 0, 0, 0, 0.096, 1);

  // Skate assembly: bladeGroup rests on the ice; bootPivot hinges at the toe for CLAP SKATES!
  const bladeGroup=group(root);
  // Gleaming steel speed-skate blade (longer & sleeker)
  box(bladeGroup, 0xdff2ff, 0, 0.022, 0.03, 0.014, 0.036, 0.56);
  // Blade anodized chassis tube
  box(bladeGroup, pal.accent, 0, 0.052, 0.02, 0.034, 0.026, 0.44);
  // Front toe hinge bridge & transverse pivot pin (clap mechanism!)
  box(bladeGroup, steel, 0, 0.074, 0.135, 0.068, 0.036, 0.055);
  const toePin=tube(bladeGroup, 0xffd24a, 0, 0.088, 0.135, 0.014, 0.095);
  toePin.rotation.z=PI/2;
  // Rear heel support cup (stays on blade when heel lifts!)
  const heelCup=box(bladeGroup, 0x223855, 0, 0.072, -0.125, 0.066, 0.032, 0.065);
  // Visible spring strut connecting blade to heel (scales as clap opens!)
  const springStrut=tube(bladeGroup, 0xffd24a, 0, 0.08, -0.02, 0.011, 0.14);

  // Boot group pivoted right at the toe hinge (0, 0.088, +0.135)
  const bootPivot=group(bladeGroup, 0, 0.088, 0.135);
  // Main carbon speed boot offset backwards from the toe hinge
  box(bootPivot, dark, 0, 0.058, -0.135, 0.145, 0.125, 0.305);
  // Bright accent heel counter & ankle cuff so heel-lift is super clear!
  box(bootPivot, pal.accent, 0, 0.038, -0.265, 0.152, 0.068, 0.065);
  box(bootPivot, pal.suit, 0, 0.115, -0.195, 0.138, 0.088, 0.165);
  box(bootPivot, white, 0, 0.015, -0.135, 0.148, 0.024, 0.295);

  legs.push({s, thigh, knee, shin, bladeGroup, bootPivot, heelCup, springStrut, toePin});

  // Articulated arm: shoulder -> upper -> elbow -> forearm -> glove
  const arm=group(body, s*0.245, 0.48, 0);
  ball(arm, pal.suit, 0, -0.14, 0, 0.094, 0.22, 0.098);
  if(s===-1){
   // Right arm gets the Long Track lane armband
   const band=at(new T.Mesh(shapes.tube, armbandMat), arm, 0, -0.16, 0);
   band.scale.set(0.104, 0.09, 0.104);
  }
  const elbow=group(arm, 0, -0.28, 0);
  ball(elbow, pal.suit, 0, -0.12, 0, 0.078, 0.185, 0.082);
  const hand=group(elbow, 0, -0.25, 0);
  ball(hand, dark, 0, -0.035, 0.015, 0.074, 0.095, 0.082);
  // Short track left-hand ice-touch glove tips (s = +1 is anatomical left in +Z forward space!)
  if(s===1){
   ball(hand, pal.accent, 0, -0.078, 0.04, 0.068, 0.032, 0.068);
  }
  arms.push({s, arm, elbow, hand});
 }

 // Ice blade trace (2 thin ribbons)
 const traceG=new T.BufferGeometry();
 const points=new T.BufferAttribute(new Float32Array(360*12*3), 3);
 traceG.setAttribute('position', points); traceG.setDrawRange(0, 0);
 const trace=at(new T.Mesh(traceG, new T.MeshBasicMaterial({
  color:0x6ea8dd, side:T.DoubleSide, transparent:true, opacity:0.38, depthWrite:false
 })), scene);
 trace.frustumCulled=false;

 // Ice spray particles when carving / braking / falling
 const spray=at(new T.InstancedMesh(shapes.rock, mat(white), 26), root);
 spray.frustumCulled=false;

 return {root, body, head, legs, arms, armbandMat, trace, points, spray};
}
// Keep skater materials out of venue disposal
owned=[];

const upVec=new V(0, 1, 0), tmpVec=new V(), tmpA=new V(), tmpB=new V();
function connectLimb(o, a, b){
 o.position.lerpVectors(a, b, 0.5);
 tmpVec.subVectors(b, a);
 const len=Math.max(0.01, tmpVec.length());
 o.scale.y=len;
 o.quaternion.setFromUnitVectors(upVec, tmpVec.divideScalar(len));
}

function configureSkates(track){
 const isLong=track.type===1;
 for(const rig of skaters3D){
  rig.trace.geometry.setDrawRange(0, 0);
  for(const leg of rig.legs){
   // Long track shows the longer clap blade, gold hinge & spring strut
   leg.bladeGroup.scale.z=isLong ? 1.12 : 0.94;
   leg.springStrut.visible=isLong;
   leg.toePin.visible=isLong;
   leg.bootPivot.rotation.x=0;
  }
 }
}

const sprayHelper=new T.Object3D();

function poseSkater(r, track, t){
 const rig=skaters3D[r.index%skaters3D.length];
 const {root, body, head, legs, arms, armbandMat, spray}=rig;
 const isLong=track.type===1;

 // Update Long Track armband color (White = Inner Lane, Red = Outer Lane)
 armbandMat.color.setHex(isLong ? (r.targetLane===0 ? 0xf5fbff : 0xff3b2b) : skaterPalette[r.index%4].suit);

 root.position.set(r.x, 0.004, r.z);

 // --- WIPEOUT / FALL ANIMATION ---
 if(r.fall>0){
  const slideAng=atan2(r.fallVx, r.fallVz);
  root.rotation.set(0, slideAng, 0, 'YXZ');
  body.position.set(0, 0.34, 0);
  body.rotation.set(-0.35, 0.4, 1.38); // lying on side sliding across ice
  head.rotation.set(0.2, -0.3, -0.5);
  for(const {s, thigh, knee, shin, bladeGroup, bootPivot} of legs){
   bladeGroup.position.set(s*0.32, 0.14, 0.45+s*0.12);
   bladeGroup.rotation.set(0.35, s*0.5, 1.15);
   bootPivot.rotation.x=0;
   knee.position.set(s*0.24, 0.28, 0.16);
   const hip=new V(s*0.12, 0, 0).applyQuaternion(body.quaternion).add(body.position);
   const ankle=new V(bladeGroup.position.x, bladeGroup.position.y+0.12, bladeGroup.position.z);
   connectLimb(thigh, hip, knee.position);
   connectLimb(shin, knee.position, ankle);
  }
  for(const {s, arm, elbow} of arms){
   arm.rotation.set(-0.9+s*0.4, 0, s*1.05);
   elbow.rotation.set(-0.6, 0, 0);
  }
  spray.visible=r.speed>1.5;
  if(spray.visible){
   const amt=clamp(r.speed/10);
   for(let j=0;j<26;j++){
    const u=(t*3.8+j*0.618)%1;
    sprayHelper.position.set((j%2?1:-1)*(0.2+u*1.1), u*(1.2-0.8*u)*amt, -u*2.4);
    sprayHelper.scale.setScalar((1-u)*0.16*amt);
    sprayHelper.updateMatrix();
    spray.setMatrixAt(j, sprayHelper.matrix);
   }
   spray.instanceMatrix.needsUpdate=true;
  }
  return;
 }

 // --- ACTIVE SKATING POSE (SHORT TRACK vs LONG TRACK) ---
 const speedNorm=clamp(r.speed/track.spec.maxSpeed);
 const lean=r.lean; // positive = leaning LEFT into counter-clockwise turn
 const cross=r.cross;
 const tuck=r.tuck;
 const brake=r.brake;
 const handIce=r.handIce;

 // Stride cycle envelope from last push
 const phase=r.stridePhase;
 const pushWave=sin(phase*PI); // 0 -> 1 -> 0 over each push stroke
 const pushSide=r.lastFoot || 1; // -1 = left leg pushed, +1 = right leg pushed (note: anatomical left is s = +1, anatomical right is s = -1)
 // Wait: in +Z forward space, +X is LEFT, -X is RIGHT!
 // So s = +1 is LEFT leg/arm, s = -1 is RIGHT leg/arm.
 // In skate.js: lastFoot = -1 means Left push (ZL), +1 means Right push (ZR).
 // Therefore anatomical side of the pushing leg is `pushAnat = -pushSide` (+1 for Left push, -1 for Right push).
 const pushAnat=-pushSide;

 // Heading & body tilt
 const skateYaw=r.a+brake*0.48;
 root.rotation.set(0, skateYaw, 0, 'YXZ');

 // Crouch & torso pitch: Long Track is deeper & flatter horizontally; Short Track leans dramatically into turns
 const baseCrouch=isLong ? (0.30+0.14*tuck+0.06*speedNorm) : (0.28+0.12*tuck+0.10*handIce+0.07*cross);
 const lateralShift=lean*(isLong ? 0.24 : 0.36);
 body.position.set(lateralShift, 0.94-baseCrouch, -0.06-0.14*tuck);

 const torsoPitch=isLong
  ? (0.72+0.36*tuck+0.12*speedNorm)
  : (0.58+0.26*tuck+0.14*cross+0.12*handIce);
 const torsoRoll=lean*(isLong ? 0.44 : 0.64); // positive roll tilts torso toward +X (left!)
 const torsoYaw=pushAnat*pushWave*(isLong ? 0.08 : 0.14)-cross*0.16;
 body.rotation.set(torsoPitch, torsoYaw, -torsoRoll, 'YXZ');
 // Keep head level and looking forward into the turn!
 head.rotation.set(-torsoPitch*0.76, lean*0.24, torsoRoll*0.55, 'YXZ');

 // --- LEGS & CLAP SKATES ---
 for(const leg of legs){
  const {s, thigh, knee, shin, bladeGroup, bootPivot, springStrut}=leg;
  const isPushLeg=(s===pushAnat);
  const clapAmt=isLong ? (s===1 ? r.clapLeft : r.clapRight) : 0;

  // Base lateral stance width
  let fx=s*(isLong ? 0.18 : 0.20)+s*brake*0.14;
  let fy=0.002;
  let fz=0;
  let bladeYaw=-s*brake*0.32;
  let bladeRoll=-torsoRoll*0.78;

  if(cross>0.12){
   // CROSSOVER FOOTWORK (B button + turning left):
   // Right leg (s = -1) sweeps IN FRONT OF AND ACROSS the left leg (+X side)!
   // Left leg (s = +1) pushes underneath toward the outside (-X side) and behind!
   const cp=r.crossPhase*tau;
   const wave=sin(cp);
   if(s===-1){
    // Right skate crosses over to the left (+X) and forward (+Z), lifting cleanly over the left blade
    const lift=Math.max(0, wave);
    fx=mix(fx, 0.16+0.14*wave, cross);
    fy=0.002+0.16*lift*cross;
    fz=mix(0, 0.24*cos(cp)+0.08, cross);
    bladeYaw=mix(bladeYaw, 0.22*cross, cross);
   }else{
    // Left skate glides and pushes under toward the outside (-X) and rear (-Z)
    const underPush=Math.max(0, -wave);
    fx=mix(fx, 0.08-0.28*underPush, cross);
    fy=0.002+0.05*Math.max(0, -cos(cp))*cross;
    fz=mix(0, -0.22*underPush, cross);
    bladeYaw=mix(bladeYaw, -0.18*cross, cross);
   }
  }else if(r.speed>0.6){
   // STRAIGHTAWAY & GLIDE STRIDE
   if(isPushLeg){
    // Pushing skate drives laterally outward (s*pushOut) and slightly back (-Z)
    const ext=smooth(phase/0.68)*(1-smooth((phase-0.78)/0.22));
    const lift=smooth((phase-0.72)/0.16)*(1-smooth((phase-0.90)/0.10));
    fx+=s*(isLong ? 0.44 : 0.34)*ext;
    fz-=0.24*ext;
    fy+=lift*(isLong ? 0.12 : 0.10);
    bladeYaw+=-s*0.26*ext;
    bladeRoll+=s*0.32*ext;
   }else{
    // Gliding support skate stays tucked directly under the center of mass
    const glideShift=sin(phase*PI)*0.07;
    fx=s*0.11+lateralShift*0.45-s*glideShift;
    fz+=0.10*(1-phase);
   }
  }

  bladeGroup.position.set(fx, fy, fz);
  bladeGroup.rotation.set(0, bladeYaw, bladeRoll, 'YXZ');

  // CLAP SKATE HINGE ANIMATION:
  // Pivot boot upward around front toe pin so heel clearly separates from blade!
  const clapAngle=clapAmt*0.54; // ~31 degrees max heel lift!
  bootPivot.rotation.x=-clapAngle;
  if(isLong){
   // Stretch spring strut visibly between blade chassis and lifted boot sole
   const stretch=0.06+clapAmt*0.16;
   springStrut.position.set(0, 0.065+stretch*0.42, -0.04);
   springStrut.scale.y=stretch/0.14;
  }

  // Compute ankle position in root space (follows lifted heel on clap skate!)
  const heelLocal=new V(0, 0.14, -0.18).applyQuaternion(bootPivot.quaternion).add(bootPivot.position);
  const ankle=heelLocal.applyQuaternion(bladeGroup.quaternion).add(bladeGroup.position);

  // Knee bends forward and tracks lean + stride
  const hip=new V(s*0.135, 0.02, 0).applyQuaternion(body.quaternion).add(body.position);
  const kneeBendZ=0.22+0.10*tuck+(isPushLeg ? -0.10*pushWave : 0.06);
  const kneeX=mix(hip.x, ankle.x, 0.52)+lean*0.14;
  const kneeY=mix(hip.y, ankle.y, 0.50)-0.04;
  const kneeZ=mix(hip.z, ankle.z, 0.50)+kneeBendZ;
  knee.position.set(kneeX, Math.max(0.24, kneeY), kneeZ);

  connectLimb(thigh, hip, knee.position);
  connectLimb(shin, knee.position, ankle);
 }

 // --- ARMS (DISTINCT SHORT TRACK vs LONG TRACK!) ---
 for(const {s, arm, elbow} of arms){
  if(isLong){
   // LONG TRACK: Classic hands-behind-the-back distance glide!
   // During hard acceleration (low speed or high pushWave), right arm swings cleanly while left stays tucked.
   const behindBack=clamp(0.35+0.65*tuck+0.55*speedNorm-0.35*cross, 0, 1);
   const sprintSwing=(1-behindBack)*(s===pushAnat ? -1 : 1)*pushWave*0.95;
   // Behind-back pose: upper arm swept back (+X pitch), forearm folded inward across lower back
   const backPitch=1.08;
   const backRoll=-s*0.32;
   const backElbow=-1.35;
   const backElbowRoll=-s*0.58;

   arm.rotation.set(
    mix(0.25+sprintSwing, backPitch, behindBack),
    0,
    mix(s*0.24, backRoll, behindBack)
   );
   elbow.rotation.set(
    mix(-0.75, backElbow, behindBack),
    0,
    mix(0, backElbowRoll, behindBack)
   );
  }else{
   // SHORT TRACK:
   // In deep left corners (handIce > 0), LEFT arm (s = +1) reaches straight down to touch/skim the ice!
   // Right arm (s = -1) swings aggressively for balance & corner drive.
   if(s===1&&handIce>0.08){
    const icePitch=-0.72-0.15*torsoPitch;
    const iceRoll=0.38+0.22*handIce;
    arm.rotation.set(mix(0.3, icePitch, handIce), 0, mix(0.25, iceRoll, handIce));
    elbow.rotation.set(mix(-0.8, -0.18, handIce), 0, 0);
   }else{
    const swingDir=(s===pushAnat ? -1 : 1);
    const swingAmp=cross>0.2 ? sin(r.crossPhase*tau)*0.95*s : pushWave*0.88*swingDir;
    // Left arm stays slightly tucked when not touching ice; right arm pumps boldly
    const behind=(s===1&&tuck>0.4) ? 0.75 : 0;
    arm.rotation.set(
     mix(0.15+swingAmp, 1.05, behind),
     0,
     mix(s*(0.28+0.18*cross), -s*0.25, behind)
    );
    elbow.rotation.set(mix(-0.85, -1.28, behind), 0, 0);
   }
  }
 }

 // Ice shaving spray on hard cornering, crossovers, or braking
 const sprayAmt=clamp((brake*0.95+cross*0.55+abs(lean)*0.45)*speedNorm);
 spray.visible=sprayAmt>0.18&&r.speed>3;
 if(spray.visible){
  for(let j=0;j<26;j++){
   const u=(t*3.1+j*0.618)%1;
   sprayHelper.position.set(
    (j%2?1:-1)*(0.18+u*sprayAmt*(0.65+0.4*sin(j*3)))-lean*0.35*u,
    u*sprayAmt*(1.05-0.75*u)*(0.55+0.45*cos(j)),
    -u*2.1-0.25
   );
   sprayHelper.scale.setScalar((1-u)*sprayAmt*0.095);
   sprayHelper.updateMatrix();
   spray.setMatrixAt(j, sprayHelper.matrix);
  }
  spray.instanceMatrix.needsUpdate=true;
 }
}

function skateTracksBehind(r){
 const rig=skaters3D[r.index%skaters3D.length];
 const {trace, points}=rig;
 const last=r.trail.at(-1);
 if(!r.trail.length)trace.geometry.setDrawRange(0, 0);
 if(r.fall>0){r.trail=[]; return;}
 if(last&&hypot(last.x-r.x, last.z-r.z)<0.42)return;

 const w=0.16+0.09*r.brake;
 const d=0.028+0.05*r.brake+0.025*r.cross;
 const ca=cos(r.a), sa=sin(r.a);
 const corners=[-w-d, -w+d, w-d, w+d].map(off=>[r.x+ca*off, 0.014, r.z-sa*off]);
 if(last){
  let i=(r.drawn||0)%360*12;
  for(const j of [0, 2]){
   for(const v of [last.corners[j], last.corners[j+1], corners[j], corners[j], last.corners[j+1], corners[j+1]]){
    points.setXYZ(i++, ...v);
   }
  }
  r.drawn=(r.drawn||0)+1;
  trace.geometry.setDrawRange(0, Math.min(360, r.drawn)*12);
  points.needsUpdate=true;
 }
 r.trail=[{x:r.x, z:r.z, corners}];
}

function viewSkater(track, r, menu, w, h, camAngle=0){
 const isLong=track.type===1;
 if(menu){
  // Hero lobby camera showcasing the skater & clap skates / rink
  const a=r.a+0.42;
  const dist=isLong ? 4.4 : 4.8;
  camera.position.set(r.x-sin(a)*dist, 1.85, r.z-cos(a)*dist);
  camera.lookAt(r.x+0.2, 0.78, r.z+0.8);
  camera.aspect=w/h; camera.fov=52;
  camera.clearViewOffset();
  if(w>730)camera.setViewOffset(w, h, -w*0.18, 0, w, h);
  camera.updateProjectionMatrix();
  return;
 }

 // Follow camera: slightly lower & closer on Long Track so clap-skate hinge motion shines!
 const a=r.yaw+camAngle;
 const dist=(isLong ? 4.35 : 5.15)+r.speed*0.065;
 const height=isLong ? 1.82 : 2.25;
 const cx=r.x-sin(a)*dist;
 const cz=r.z-cos(a)*dist;
 camera.position.set(cx, height, cz);
 camera.lookAt(r.x+sin(a)*3.5, 0.86+r.tilt*1.4, r.z+cos(a)*3.5);
 camera.aspect=w/h;
 camera.fov=59+clamp(r.speed/16)*8+(w<h?9:0);
 camera.clearViewOffset();
 camera.updateProjectionMatrix();
}
