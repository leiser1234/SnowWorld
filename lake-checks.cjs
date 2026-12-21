'use strict';
const L=require('./lake-core.js'),assert=require('node:assert/strict');
function tick(g,n=1,a={},b={}){for(let j=0;j<n;j++)L.step(g,[a,b])}
for(let j=0;j<6;j++){
 const g=L.game(0),p=g.p[0];p.jump=j;
 tick(g,1,{action:true});
 tick(g,52);
 const before=p.face;
 tick(g,Math.round(L.jumps[j].air/L.dt/2));
 assert(p.y>.5);
 tick(g,Math.round(L.jumps[j].air/L.dt/2)+8);
 assert(Math.abs(p.face-before-(j===5?3:2)*Math.PI)<.08);
 tick(g,90);assert.equal(p.done,1);assert.equal(p.y,0);
}
for(let j=0;j<3;j++){
 const g=L.game(1);g.p[1].spin=j;
 tick(g,200,{x:1},{spin:true});
 assert(g.p[0].x>0);assert(g.p[1].face>10);
 tick(g);assert(!g.p[1].move);
 tick(g,900,{x:1},{z:-1});assert(g.p[0].x<=16.6&&g.p[1].z>=-12.8);
}

// Turning backwards changes the pose, not the direction of travel.
for(let j=0;j<6;j++){
 const g=L.game(0),p=g.p[0];
 tick(g,1,{reverse:true,next:j});tick(g,65,{x:1});
 assert(p.vx>5&&p.backwards&&Math.abs(p.face-p.dir-Math.PI)<.001);
 const previous=p.face;
 tick(g,1,{action:true});
 assert(Math.abs(p.face-previous)<.05);
 tick(g,52);
 assert(Math.abs(p.face-p.entry-(j===5?0:Math.PI))<.08);
 tick(g,210);
 assert(p.done===1&&p.backwards&&p.back===Math.PI);
 tick(g,1,{reverse:true});tick(g,50);
 assert(!p.backwards&&p.face===p.dir);
}
{
 const g=L.game(1),p=g.p[0];
 tick(g,1,{spin:true,next:1,pull:true});
 tick(g,140,{spin:true,z:-1,az:1});
 assert(p.jump===0&&p.arms>.99&&p.sit>.99&&p.pull<.01);
 assert(p.x===-4&&p.z===0&&g.p[1].rate===0);
 const slow=p.rate;
 tick(g,120,{spin:true,pull:true});
 assert(p.rate>slow*2&&p.pull>.99&&p.arms<.01&&p.sit<.01);
 const fast=p.rate,heading=p.face;
 tick(g,1,{spin:true});
 assert(p.pull>.9&&p.rate<fast&&p.face-heading>0&&p.face-heading<=fast*L.dt);
 tick(g,135,{spin:true});
 assert(p.rate<slow+.2&&p.pull<.01);
 tick(g,45);
 assert(p.shape===0&&!p.move);
}
for(const i of [0,1]){
 const g=L.game(4),p=g.p[i];
 g.puck.owner=i;
 const commands=[{},{}];
 commands[i]={ax:i?-1:1,az:1,goalLock:true};
 p.target={type:'ice',x:2,z:3};
 L.step(g,commands);
 assert.equal(p.target.type,'net');
 assert.equal(L.targetPoint(g,p).x,i?-L.goal:L.goal);
 assert.equal(p.target.h,0);
 tick(g,5);
 commands[i]={ax:.7,az:-.7};
 for(let j=0;j<50;j++)L.step(g,commands);
 assert(p.target.h>.95&&p.target.v<-.95);
 commands[i]={lock:true};L.step(g,commands);
 assert.equal(p.target,null);
}

// The west shore (no net in practice) and the space behind each net.
for(const [mode,side] of [[2,-1],[2,1],[3,1],[4,-1],[4,1],[5,1]]){
 const g=L.game(mode),p=g.p[0];
 Object.assign(p,{x:15.75*side,z:-3.2,vz:6,dir:0});
 if(g.p[1]&&!g.goalie)Object.assign(g.p[1],{x:0,z:-5});
 for(let j=0;j<106;j++){
  const x=p.x,z=p.z;
  tick(g,1,{z:1});
  assert(Math.hypot(p.x-x,p.z-z)<.081);
 }
 assert(p.z>3&&Math.abs(p.x)>15);
}
function loose(g,x,z,vx=0,vz=0){
 Object.assign(g.puck,{owner:-1,x,z,vx,vz});
}
for(const side of [-1,1]){
 const g=L.game(2);
 loose(g,side*16.8,0);
 Object.assign(g.p[0],{x:side*15.95,z:0});
 tick(g);assert.equal(g.puck.owner,0);
}
const rebound=L.game(2);
loose(rebound,16,0,-12);
tick(rebound,18);
assert(rebound.puck.vx>0&&!rebound.score[0]);
const wall=L.game(2);
loose(wall,13.92,-3,0,10);
tick(wall,18);
assert(wall.puck.vz<0&&!wall.score[0]);
const sweep=L.game(2);
let last=sweep.p[0].aim;
for(let j=0;j<180;j++){
 const a=j*Math.PI/179;
 tick(sweep,1,{ax:Math.cos(a),az:-Math.sin(a)});
 const next=sweep.p[0].aim;
 assert(next>=last-1e-7&&next-last<.025);last=next;
}
assert(last>4.55);
const fixed=L.game(2);
tick(fixed,50,{ax:0,az:-1});tick(fixed,1,{lock:true});
assert.equal(fixed.p[0].target.type,'ice');
const spot=L.targetPoint(fixed,fixed.p[0]);
tick(fixed,100,{x:1,az:1});
assert.deepEqual(L.targetPoint(fixed,fixed.p[0]),spot);
assert(fixed.p[0].x>4);
tick(fixed,1,{lock:true});assert.equal(fixed.p[0].target,null);

const solo=L.game(2);
tick(solo,1,{action:true});assert.equal(solo.puck.owner,0);
tick(solo,16);const wrist=solo.puck.vx;
assert(wrist>17);
tick(solo,20,{x:-1});assert(Math.abs(solo.p[0].face-Math.PI/2)<.01);
tick(solo,100);
assert(solo.waiting&&solo.score[0]===1);
const x=solo.p[0].x;
tick(solo,260,{x:-1});
assert(solo.waiting&&solo.p[0].x<x-5);
tick(solo,1,{reload:true});
assert(solo.collect&&!solo.waiting&&solo.puck.owner===-1);
assert.equal(solo.puck.vx,0);
for(let i=0;i<600&&solo.collect;i++){
 const p=solo.p[0],o=solo.puck;
 tick(solo,1,{x:o.x-p.x,z:o.z-p.z});
}
assert.equal(solo.puck.owner,0);
const slap=L.game(2);
tick(slap,105,{slap:true});tick(slap,9);assert.equal(slap.puck.owner,0);
tick(slap,12);assert(slap.puck.vx>wrist+10);
tick(slap,90);assert.equal(slap.score[0],1);
const team=L.game(3);
tick(team,50,{ax:4,az:6});tick(team,1,{lock:true});
assert.equal(team.p[0].target.type,'partner');
tick(team,1,{action:true});tick(team,75);
assert.equal(team.puck.owner,1);
tick(team,1,{},{pass:true});tick(team,75);assert.equal(team.puck.owner,0);
const duel=L.game(4);
tick(duel,73,{x:1});assert.equal(duel.puck.owner,0);
tick(duel,80);duel.p[1].x=duel.p[0].x+1.2;duel.p[1].z=duel.p[0].z;
tick(duel,1,{},{action:true});assert.equal(duel.puck.owner,1);
duel.p[0].z=4;
tick(duel,1,{},{action:true});tick(duel,160);assert.equal(duel.score[1],1);
for(const ax of [-.707,.707])for(const az of [-.707,.707]){
 for(const match of [true,false]){
  const g=L.game(5),keeper=match?{ax,az}:{ax:-ax,az};
  tick(g,1,{lock:true});
  tick(g,65,{ax,az},keeper);
  assert.equal(g.p[0].target.type,'net');
  tick(g,1,{action:true,ax,az},keeper);
  tick(g,160,{},keeper);
  assert.deepEqual(g.score,match?[0,1]:[1,0]);
 }
}
const goalie=L.game(5);
for(let i=0;i<5;i++){
 if(i){
  tick(goalie,1,{reload:true});tick(goalie,130);
  assert.equal(goalie.clock,15);assert(goalie.collect);
  Object.assign(goalie.p[0],{x:goalie.puck.x,z:goalie.puck.z});tick(goalie,1);
 }
 tick(goalie,1,{action:true});tick(goalie,140,{}, {crouch:true});
 assert(goalie.waiting&&goalie.p[1].crouch>.95);
}
assert(goalie.over);assert.deepEqual(goalie.score,[0,5]);
tick(goalie,1,{reload:true});assert.equal(goalie.attempt,1);assert.equal(goalie.puck.owner,-1);
const timer=L.game(5);tick(timer,1810);assert.equal(timer.score[1],1);
console.log('Passed backward entries, spin controls, direct goal lock, figure skating, both shores, nets, aim, passing, shooting, steals, reload and goalie saves.');
