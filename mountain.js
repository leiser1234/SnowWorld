'use strict';
// Standard slalom tuning is the baseline. Length is relative to those skis.
const models=[
 {name:'Slalom',length:1,width:1,paint:teal,turn:1,woodsTurn:1,drag:1,woodsDrag:1,plow:.4,limit:108,woodsLimit:108,jump:4.7,tip:'Balanced · Original handling'},
 {name:'Downhill',length:1.34,width:.94,paint:0xe63c31,turn:.90,woodsTurn:.44,drag:.43,woodsDrag:2.35,plow:1.2,limit:130,woodsLimit:62,jump:4.7,tip:'Up to 130 km/h · Wide turns in powder'},
 {name:'Off-trail',length:.80,width:1.32,paint:0x663bab,turn:1.17,woodsTurn:1.25,drag:1.17,woodsDrag:.86,plow:.21,limit:99,woodsLimit:114,jump:5.85,tip:'Quick turns · Higher jumps'}
];
const courses=['Free ski','Downhill','Slalom'];
const mountain={model:0,course:0,gates:[],next:0,hits:0,missed:0,flash:0,feedback:''};
try{
 const saved=JSON.parse(localStorage.getItem('pine.mountain'));
 if(models[saved?.model])mountain.model=saved.model;
 if(courses[saved?.course])mountain.course=saved.course;
}catch{}
const gear=()=>models[mountain.model];
const powder=()=>smooth((Math.abs(p.x-trailX(p.z))-8.6)/3.6);
const skiLimit=()=>mix(gear().limit,gear().woodsLimit,powder())/3.6;
function rememberMountain(){
 try{localStorage.setItem('pine.mountain',JSON.stringify({model:mountain.model,course:mountain.course}))}catch{}
}
function fitSkis(){
 const model=gear();
 for(let ski of blades){
  ski.scale.set(model.width,1,model.length);
  ski.children[1].material=mat(model.paint);
  ski.children[3].material=mat(model===models[2]?0x79f5cd:gold);
  ski.children[4].scale.z=.46/model.length;
 }
 $('gearName').textContent=model.name;
 $('gearType').style.setProperty('--ski',new T.Color(model.paint).getStyle());
 $('courseName').textContent=courses[mountain.course];
}
function changeGear(){
 mountain.model=(mountain.model+1)%3;
 fitSkis();rememberMountain();tone(330,.14,580);toast(gear().tip);
}
function changeCourse(){
 if(skiState.courseLocked){toast('Course locked · '+(padUI?'hold #'+binding.Restart:'T')+' to restart');return}
 mountain.course=(mountain.course+1)%3;
 rememberMountain();summit();tone(392,.25,784);
}
$('gearType').onclick=()=>skiAction('A');
$('raceType').onclick=()=>skiAction('R3');
const raceTracks=new Map();
function addGate(x,z,width,number,tight){
 const left=x-width/2,right=x+width/2,paint=number%2?0xe33936:0x1164bd;
 const poles=group(),cloth=new T.MeshLambertMaterial({color:paint});
 for(let side of [-1,1]){
  let post=side<0?left:right,y=skiHeight(post,z);
  for(let dir of [0,1]){
   const u=post+dir*side*1.15;
   tube(poles,cloth,u,y+1.17,z,.054,2.61);
   tube(poles,snow,u,y+2.45,z,.058,.16);
  }
  const middle=post+.575*side;
  box(poles,cloth,middle,y+1.76,z,1.16,.88,.04);
  for(let d of [-1,1])box(poles,snow,middle,y+1.76+d*.105,z,.43,.106,.075).rotation.z=side*d*.55;
  if(tight)box(poles,gold,middle,y+1.36,z,1.18,.1,.084);
 }
 // The colored stripe marks the exact opening where the skier is scored.
 for(let i=0;i<6;i++){
  let a=left+width*i/6,b=left+width*(i+1)/6;
  beam(poles,cloth,[a,skiHeight(a,z)+.03,z],[b,skiHeight(b,z)+.03,z],.043);
 }
 poles.visible=false;
 return {poles,cloth,paint,z,x,width,number,tight};
}
function makeCourse(type){
 const slalom=type===2,gates=[];
 let z=runStart+30;
 for(let i=0;z<-18;i++){
  const combo=slalom&&i%12>=8&&i%12<=10,sign=i%2?-1:1;
  const x=trailX(z)+sign*(slalom?(combo?3.65:3.05):1.45);
  gates.push(addGate(x,z,slalom?4.7:10.8,i+1,combo));
  z+=slalom?(combo&&i%12!==10?11:23+Math.sin(i*2)*2):57+Math.sin(i)*5;
 }
 return gates;
}
function resetMountain(){
 const m=mountain;
 for(const g of m.gates)g.poles.visible=false;
 if(m.course&&!raceTracks.has(m.course))raceTracks.set(m.course,makeCourse(m.course));
 m.gates=raceTracks.get(m.course)||[];
 for(let g of m.gates)g.cloth.color.set(g.paint);
 Object.assign(m,{next:0,hits:0,missed:0,feedback:'',flash:0});
 fitSkis();resetYeti();
}
function raceCrossings(oldX,oldZ){
 const m=mountain,g=m.gates[m.next];
 if(!g||p.z<g.z)return;
 // A collision can push the player past a gate between steps.
 if(oldZ>=g.z){m.next++;m.missed++;return}
 const at=mix(oldX,p.x,(g.z-oldZ)/(p.z-oldZ)),clear=Math.abs(at-g.x)<=g.width/2;
 if(clear)m.hits++;else m.missed++;
 g.cloth.color.set(clear?0x00a97b:0x68798b);
 m.next++;m.flash=time+.85;m.feedback=clear?'Gate cleared':'Missed  +2 s';
 tone(clear?574:147,.23,clear?1046:90);
}
function raceResult(){
 const m=mountain;
 return m.course?m.hits+'/'+m.gates.length+' gates · '+(skiState.elapsed+m.missed*2).toFixed(1)+' s total':'Pine Hollow · '+skiState.elapsed.toFixed(1)+' s';
}
function mountainHud(){
 let m=mountain,on=mode===4;
 $('mountain').hidden=!on;
 for(let g of m.gates)g.poles.visible=on&&g.z-p.z<170&&p.z-g.z<26;
 if(!on)return;
 let active=skiState.running&&!skiState.done;
 $('mountain').classList.toggle('running',active);
 const locked=skiState.courseLocked;
 $('raceType').disabled=locked;
 $('courseButton').hidden=locked;
 $('raceType').title=locked?'Restart to change course':'Cycle Free ski, Downhill and Slalom';
 $('raceKey').textContent=locked?'Locked':'Course';
 $('raceScore').hidden=!m.course;
 if(!m.course)return;
 const next=m.gates[m.next];
 const feedback=time<m.flash?m.feedback:next?(next.tight?'Hairpin':'Gate '+next.number)+' · '+Math.ceil(Math.max(0,next.z-p.z))+' m':'Finish · '+(skiState.elapsed+2*m.missed).toFixed(1)+' s';
 $('gateNext').textContent=feedback;
 $('gateCount').textContent=m.hits+' / '+m.gates.length+' cleared  ·  +'+(2*m.missed)+' s';
 $('raceScore').classList.toggle('tight',!!next?.tight||time<m.flash&&m.feedback.startsWith('Missed'));
}
