// Pure simulation. d is distance along the fall line, x is offset from lane centre.
const Moguls = (() => {
  const {sin,cos,PI,abs,min,max,sqrt,exp}=Math, clamp=(x,a=0,b=1)=>min(b,max(a,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const STEP=1/120, length=250, slope=26*PI/180, cs=cos(slope), sn=sin(slope);
  const lips=[44,192], bends=[];
  for(const [start,n,gap] of [[8,6,4.9],[74,23,4.86],[222,6,4.53]]){
    for(let j=0;j<n;j++)bends.push({d:start+j*gap,dir:bends.length%2?1:-1});
  }
  const lane=i=>i?4.25:-4.25;
  // Smooth outrun, snow ramps and staggered rows with troughs between bumps.
  function base(d){const t=clamp(d-length,0,14);return -sn*(min(length,d)+t-t*t/28)}
  function snow(d,x){
    let y=base(d);
    for(const lip of lips){
      const t=d-lip;
      if(t>=-5 && t<3)y+=1.78*(t<=0?(1+t/5)**2:1-smooth(t/3));
    }
    let row=0;
    if(d<39)row=smooth((d-3)/4)*smooth((38-d)/4);
    else if(d<185)row=smooth((d-67)/6)*smooth((186-d)/5);
    else row=smooth((d-215)/6)*smooth((251-d)/5);
    if(!row)return y;
    const phase=d<39?(d-8)/4.9:d<185?(d-74)/4.86+6:(d-222)/4.53+29;
    const a=cos(PI*(x-.68)/1.36),b=cos(PI*phase);
    return y+row*(.54*(.5+.5*a*b)**1.8+.075*cos(phase*PI*2)+.04*sin(x*2+d*1.4));
  }
  function create(i,hard){
    return {i,hard,d:0,x:0,vx:0,speed:0,time:0,turn:0,hits:0,points:0,streak:0,chain:0,
      dir:0,edge:0,steer:0,next:0,armed:false,take:0,air:null,jumps:[],sink:0,
      end:null,slide:0,msg:'',ttl:0,wobble:0,lastBeat:-99};
  }
  function note(p,msg){p.msg=msg;p.ttl=.68}
  function turns(p){return 50*p.points/bends.length}
  function airScore(p){return p.jumps.reduce((t,j)=>t+j.score,0)}
  function rating(p,fastest){
    const gap=max(0,Math.round(p.time*100)-Math.round(fastest*100));
    // FIS Direct Comparison time points. Solo uses a fixed 24.5 second reference.
    const speed=p.end==='finish'?(gap===0?25:max(0,24.5-.025*gap)):0;
    const tech=turns(p),air=airScore(p);
    return {tech,air,speed,total:p.end==='crash'?0:tech+air+speed};
  }
  function beat(p,q){
    const k=bends[p.turn];
    if(!k || k.d-p.d>3.45 || p.time-p.lastBeat<.19)return;
    p.lastBeat=p.time;
    // An edge change fractionally before the crest puts the skier in the trough.
    const offset=k.d-p.d-.48;
    const correct=q===k.dir,quality=correct?clamp(1-max(0,abs(offset)-.63)/3.1,.22,1):0;
    p.points+=quality*clamp(1-max(0,abs(p.x)-1.15)*.22);
    p.dir=q;p.edge=1;p.steer=q*(.72+quality*.28);
    p.vx=q*(2.35+quality*1.82)-p.x*1.05;
    p.streak=correct?p.streak+1:0;p.chain=max(p.chain,p.streak);
    if(correct)p.hits++;
    p.speed=clamp(p.speed+(correct?.21*quality:-1.36),3,13.1);
    p.wobble=correct?0:.42;
    note(p,!correct?'Wrong edge':quality>.93?'Perfect':quality>.6?'Good':offset>0?'Early':'Late');
    p.turn++;
  }
  function launch(p){
    const power=p.armed?p.take:0, v=p.speed;
    const along=v*(.94-.06*power),vy=p.armed?2.58+1.86*power+.081*v:-.38;
    const rel=vy+sn*along;
    const duration=(rel+sqrt(rel*rel+2*9.81*1.78))/9.81;
    p.air={start:lips[p.next],t:0,along,vy,duration,power,hit:p.armed,
      landing:0,late:false,spin:0,flip:0,second:0,started:-1,pose:'',grab:0,cork:0,held:0,
      variety:0,kind:'Straight air'};
    p.next++;p.armed=false;p.take=0;p.ttl=0;p.edge=0;p.dir=0;p.vx*=.28;
  }
  function name(f){
    const list=[];
    if(f.cork)list.push('Cork');
    if(f.flip)list.push(f.flip>0?'Front flip':'Backflip');
    if(f.spin)list.push((abs(f.spin)*360)+'°');
    if(f.pose)list.push(f.pose);
    if(f.grab)list.push(f.grab===2?'Double grab':f.grab<0?'Left grab':'Right grab');
    return list.join(' + ')||'Straight air';
  }
  function fly(p,c,dt){
    const f=p.air;f.t+=dt;
    const left=f.duration-f.t;
    if(c.a && !f.landing){
      if(left>=.155)f.landing=f.t;
      else f.late=true;
    }
    if(!f.landing && left>.38 && f.hit){
      const spin=abs(c.x)>.52?Math.sign(c.x):0,flip=abs(c.y)>.52?-Math.sign(c.y):0;
      if(f.started<0 && left>.91 && (spin||flip)){
        f.spin=spin;f.flip=flip;f.started=f.t;
      }
      if(f.spin && left>.8 && f.t-f.started>.58 && spin===f.spin && !f.flip){f.spin*=2;f.second=f.t}
      if(c.l||c.r)f.grab=c.l&&c.r?2:c.l?-1:1;
      if(c.zl&&c.zr)f.pose='Cross';
      else if(c.zl||c.zr)f.cork=c.zl?-1:1;
      if(abs(c.rx)>.52 || abs(c.ry)>.52)
        f.pose=abs(c.rx||0)>abs(c.ry||0)?(c.rx<0?'Left twister':'Right twister'):c.ry<0?'Spread eagle':'Daffy';
      f.kind=name(f);
      if(f.kind!=='Straight air')f.held+=dt;
    }
    p.d=f.start+f.along*f.t;p.x=clamp(p.x+p.vx*dt,-3,3);
    if(left>0)return;
    const crash=p.hard&&!f.landing;
    const repeat=p.jumps.some(j=>j.name===f.kind);
    const dd=2.1+2.45*abs(f.spin)+3.45*abs(f.flip)+2*!!f.pose+1.45*!!f.cork+1.8*!!f.grab;
    const execution=(.58+.42*f.power)*(.8+.2*clamp(f.held/.55));
    const score=crash||!f.hit?0:min(12.5,dd*execution*(repeat?.75:1));
    p.jumps.push({name:!f.hit?'Missed takeoff':f.kind,score,crash,repeat});
    p.air=null;p.sink=.42;p.speed*=f.hit?1:.78;
    if(crash){p.end='crash';p.msg=f.late?'Late landing':'No landing press';return}
    note(p,!f.hit?'Ride over':repeat?'Repeat · +'+score.toFixed(1):'Landed · +'+score.toFixed(1));p.ttl=1.05;
  }
  function step(p,c,dt=STEP){
    if(p.end){
      p.slide+=dt;
      p.speed=max(0,p.speed-dt*(p.end==='crash'?12:3.5));
      p.d+=dt*p.speed;return;
    }
    p.time+=dt;p.sink=max(0,p.sink-dt);p.ttl=max(0,p.ttl-dt);p.wobble=max(0,p.wobble-dt);
    if(p.air){fly(p,c,dt);return}
    const lip=lips[p.next],dist=lip-p.d;
    if(c.a && dist>=0 && dist<=9){
      p.armed=true;p.take=max(p.take,clamp(1-max(0,abs(dist-2.5)-1.85)*.085,.55,1));
    }
    if(c.left!==c.right && (c.left||c.right))beat(p,c.left?-1:1);
    const k=bends[p.turn];
    if(k && p.d>k.d+1.58){
      p.turn++;p.streak=0;p.wobble=.38;p.speed=max(4,p.speed-.91);note(p,'Missed');
    }
    p.edge=max(0,p.edge-dt*2.36);
    const target=clamp((c.x||0)*1.62,-1.62,1.62);
    p.vx+=((target-p.x)*9-4.25*p.vx+p.steer*p.edge*3.1)*dt;
    p.x=clamp(p.x+p.vx*dt,-2.95,2.95);
    p.speed=clamp(p.speed+(5.15-.035*p.speed*p.speed-.18*abs(p.x))*dt,0,13.1);
    p.d+=p.speed*dt;
    if(p.d>=lip){p.d=lip;launch(p)}
    if(p.d>=length){p.time-=(p.d-length)/p.speed;p.end='finish';p.d=length}
  }
  function rival(p){
    const k=bends[p.turn],f=p.air,c={};
    if(f){
      c.x=p.next===1?1:0;c.y=p.next===2?1:0;c.ry=-1;
      c.a=!f.landing && f.duration-f.t<.43;return c;
    }
    if(k && k.d-p.d<1.35+1.65*sin(17*p.turn)){
      if(p.turn%7!==3)c[k.dir<0?'left':'right']=true;
    }
    c.a=!p.armed && lips[p.next]-p.d<4.8;return c;
  }
  function height(p){
    const f=p.air;
    return f?base(f.start)+1.78+f.vy*f.t-4.905*f.t*f.t:snow(p.d,p.x);
  }
  return {create,step,STEP,base,height,clamp,smooth,turns,airScore,rating,rival,lane,lips,bends,snow,slope,length,cs,sn};
})();
if(typeof module!=='undefined')module.exports=Moguls;
