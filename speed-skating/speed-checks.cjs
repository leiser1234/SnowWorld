'use strict';
const assert=require('assert'),S=require('./speed-core.js');
const line=(r,x)=>S.clamp((x-r.x)*1.2-r.side*.2,-1,1);
function run(styles,laps,level=null,humans=1){
 const all=S.field(humans,laps,level);all.forEach(S.start);
 let sideways=0,slowest=99,t=0;
 while(all.some(r=>r.phase==='race')&&t<900){
  t+=S.dt;const old=all.map(r=>r.x);
  S.advance(all,styles.map((f,i)=>f(all[i],all)));
  all.forEach((r,i)=>{
   sideways=Math.max(sideways,Math.abs(r.x-old[i]));
   if(r.phase==='race'&&r.timer>5)slowest=Math.min(slowest,r.v);
   assert(Math.abs(r.x)<=S.tune.limit+1e-9,'Left the ice');
  });
 }
 return {all,sideways,slowest};
}
const solo=(f,laps)=>S.time(run([f],laps).all[0]);

// The oval closes smoothly and is measured correctly.
const s=S.course.samples,e=s.at(-1);
assert(Math.hypot(e.x+e.dx/4-s[0].x,e.z+e.dz/4-s[0].z)<.01);
assert(Math.abs(e.dx-s[0].dx)<.01&&s.length===S.length*4);

// Every way of holding the controls still finishes, even the bad ones.
const styles={
 push:()=>({push:1}),inside:r=>({push:1,steer:line(r,-2.6)}),nothing:()=>({}),
 left:()=>({push:1,steer:-1}),right:()=>({push:1,steer:1}),mash:r=>({push:Math.floor(r.time*12)%2,steer:line(r,-2.6)}),
 paced:r=>{const b=S.course.at(r.d+4).bend>.01;return {push:!b,rest:b,steer:line(r,-2.6)}}
};
const table={};
for(const [name,f] of Object.entries(styles))table[name]=[1,2,4,6].map(n=>solo(f,n));
for(const [name,t] of Object.entries(table))for(const v of t)assert(v>25&&v<290,name+' '+v);
// Hands off the stick stays clear of the soft edge, and pushing always helps.
for(let i=0;i<4;i++){assert(table.push[i]<table.nothing[i]);assert(table.inside[i]<table.push[i])}
// Pacing beats holding the button or mashing it in a long race.
for(const i of [2,3]){assert(table.paced[i]<table.inside[i]-5);assert(table.paced[i]<table.mash[i]-5)}
// Skating the outside costs time but never more than about a quarter.
assert(table.right[1]<table.push[1]*1.3);

// Two players who ram each other for a whole race lose only a little.
const ram=(r,all)=>{
 const o=all.filter(o=>o!==r).sort((a,b)=>Math.abs(S.gap(a,r))-Math.abs(S.gap(b,r)))[0];
 return {push:1,steer:S.clamp((o.x-r.x)*3,-1,1)};
};
const fight=run([ram,ram],2,null,2),pack=run([ram],4,2);
assert(fight.all.every(r=>r.bumps>0&&r.phase==='done'));
for(const f of [fight,pack]){assert(f.sideways<.05,'Thrown sideways');assert(f.slowest>8.5,'Stopped by contact')}
assert(S.time(fight.all[0])<table.push[1]+6);

// Three fixed computer levels, in order, at every distance.
const levels=S.levels.map((_,i)=>[1,2,4,6].map(n=>Math.min(...run([styles.nothing],n,i).all.slice(1).map(S.time))));
for(let i=0;i<4;i++)assert(levels[0][i]>levels[1][i]&&levels[1][i]>levels[2][i]);

// Lap times add up and both players see opposite gaps.
const [a,b]=S.field(2,3);[a,b].forEach(S.start);
while(a.phase!=='done'||b.phase!=='done'){S.advance([a,b],[styles.inside(a),styles.push(b)]);S.compare(a,b)}
assert.equal(a.lapTimes.length,3);assert(Math.abs(a.lapTimes.reduce((x,y)=>x+y)-a.finish)<1e-6);
assert.equal(a.splits.length,15);a.splits.forEach((v,i)=>assert(Math.abs(v+b.splits[i])<1e-9));

const f=t=>t.map(v=>v.toFixed(1).padStart(6)).join(' ');
console.log('Seconds for 1, 2, 4 and 6 laps');
for(const [name,t] of Object.entries(table))console.log(name.padEnd(9),f(t));
levels.forEach((t,i)=>console.log(S.levels[i].name.padEnd(9),f(t)));
console.log('Oval, forgiving steering, pacing, bumps, computer levels, laps and splits passed.');
