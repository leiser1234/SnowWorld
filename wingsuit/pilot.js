'use strict';
const palette=[0xf62c27,0x1574ff],dark=0x102039;
const up=new V(0,1,0),temp=new V();
function join(o,a,b){
 o.position.lerpVectors(a,b,.5);temp.subVectors(b,a);
 o.scale.y=temp.length();o.quaternion.setFromUnitVectors(up,temp.normalize());
}
function cloth(parent,points,triangles,color){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setIndex(triangles);g.computeVertexNormals();
 return at(new T.Mesh(g,new T.MeshLambertMaterial({color,side:T.DoubleSide})),parent);
}
function parachute(parent,color){
 const root=group(parent),cords=[],cells=[];
 // Each ram-air cell is a separate inflated airfoil with an open leading edge.
 for(let i=-5;i<=5;i++){
  const cell=group(root),c=abs(i)===3?white:abs(i)===5?navy:color;
  const points=[],faces=[];
  for(let j=0;j<=10;j++){
   const a=j*PI/10;
   for(let k=0;k<=6;k++){
    const u=k/6;
    points.push([-.403*cos(a),.08+.36*sin(a)*(.64+.36*sin(PI*u))+.21*sin(PI*u)-.32*u*u,1.45-u*2.97]);
    if(k&&j){const q=j*7+k;faces.push(q-8,q-1,q,q-8,q,q-7)}
   }
  }
  cloth(cell,points,faces,c);
  cloth(cell,[[-.4,.08,1.45],[.4,.08,1.45],[-.4,-.24,-1.52],[.4,-.24,-1.52],[0,-.21,1.45]],
   [0,1,4,0,2,4,2,3,4,3,1,4],c);
  box(cell,dark,0,.07,1.42,.58,.22,.04);
  box(cell,c,0,-.117,1.44,.7,.102,.1);
  cells.push({cell,i});
  if(i%2)for(const z of [-1.12,1.14]){
   const line=tube(root,0x233e52,0,0,0,.013,1);
   cords.push({line,cell,top:new V(0,0,z),bottom:new V(Math.sign(i)*.28,.57,z*.12)});
  }
 }
 return {root,cells,cords};
}
function makePilot(i){
 const root=group(scene),body=group(root),parts=[],wings=group(body);
 const color=palette[i],accent=i?0x3cf4ee:0xffb036;
 ball(body,color,0,.27,0,.276,.416,.17);
 ball(body,dark,0,-.012,0,.239,.167,.16);
 const head=group(body,0,.763,.036);
 ball(head,dark,0,0,0,.189,.201,.196);
 ball(head,white,0,.062,-.028,.207,.192,.207);
 ball(head,accent,0,.074,-.024,.058,.19,.215);
 ball(head,0x0d3147,0,.01,.137,.2,.124,.128);
 ball(head,0x4ddcef,0,.048,.165,.18,.077,.107);
 // Compact, unnumbered pack with stitched contrast panels.
 ball(body,dark,0,.292,-.153,.235,.348,.129);
 ball(body,color,0,.307,-.189,.207,.297,.108);
 for(const s of [-1,1]){
  const stripe=box(body,white,s*.087,.406,-.287,.19,.032,.026);
  stripe.rotation.z=s*.52;
  box(body,dark,s*.17,.34,.139,.044,.536,.041).rotation.z=-s*.15;
  const limb=(c,r)=>tube(body,c,0,0,0,r,1);
  const hand=ball(body,dark,0,0,0,.077,.103,.083);
  const boot=group(body);
  ball(boot,dark,0,0,.045,.097,.112,.17);
  box(boot,accent,0,-.07,.047,.165,.04,.24);
  parts.push({s,hand,boot,shoulder:new V(s*.183,.54,0),hip:new V(s*.119,0,0),
   outer:limb(color,.104),cuff:limb(white,.091),inner:limb(color,.088),
   thigh:limb(color,.128),shin:limb(dark,.105),knee:ball(body,color,0,0,0,.114,.138,.129)});
  const piece=(c,...a)=>cloth(wings,a.map(([x,y,z])=>[s*x,y,z]),[0,1,2,0,2,3],c);
  piece(color,[.17,.53,0],[.95,.36,0],[.49,-.79,0],[.1,-.16,0]);
  piece(white,[.92,.33,-.018],[.846,.33,-.018],[.416,-.68,-.018],[.49,-.74,-.018]);
  piece(dark,[.85,.31,-.026],[.806,.31,-.026],[.39,-.62,-.026],[.43,-.68,-.026]);
  piece(accent,[.26,.15,-.038],[.72,.22,-.038],[.63,.14,-.038],[.23,.09,-.038]);
 }
 cloth(wings,[[-.14,0,0],[.14,0,0],[.48,-.83,0],[-.48,-.83,0]],[0,1,2,0,2,3],color);
 cloth(wings,[[-.45,-.74,-.02],[.45,-.74,-.02],[.47,-.8,-.02],[-.47,-.8,-.02]],[0,1,2,0,2,3],white);
 const canopy=parachute(root,color);
 const shadow=at(new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x113154,transparent:true,opacity:.38,depthWrite:false})),scene);
 shadow.rotation.x=-PI/2;
 return {root,head,body,parts,wings,canopy,shadow,smoke:smokeTrail(i)};
}
function pose(r,model,waiting=false){
 const {root,head,body,parts,wings,canopy,shadow}=model;
 const landed=r.result&&r.result.success,run=landed?clamp(r.runout*1.9):0;
 const flight=waiting?0:(r.start?1:smooth(r.clock/.92))*(1-smooth(r.opening*1.6));
 const silk=waiting?0:smooth(r.opening*2)*(1-run),turn=r.roll;
 const bend=landed?sin(PI*clamp(r.runout/.72))*(r.result.clean?.13:.32):0;
 root.position.set(r.x,r.y-bend,r.z);
 root.rotation.set(0,r.yaw,-turn*(.27+.44*flight),'YXZ');
 const incline=atan2(r.sink,r.v);
 body.rotation.set(flight*(1.54+incline*.8)+silk*(r.pitch-.18)+run*.19+bend*.9,0,.18*turn+r.spin,'ZXY');
 if(r.result&&!landed)body.rotation.x=mix(body.rotation.x,1.47,smooth(r.runout*2));
 head.rotation.x=-flight*.98;
 wings.visible=flight>.05;wings.scale.set(flight*r.span,flight,1);
 for(const part of parts){
  const {s,hand,boot,shoulder,hip,outer,inner,thigh,shin,knee,cuff}=part;
  const brake=s>0?r.left:r.right;
  const stride=sin(r.runout*13)*exp(-r.runout*1.8)*s*run;
  const wrist=new V(s*(.32+flight*(.93*r.span-.32)+.14*silk),-.11+.47*flight+silk*(1-.62*brake),.08-.1*flight+.18*silk+.23*stride);
  const elbow=wrist.clone().lerp(shoulder,.47);elbow.y-=.15*silk;elbow.x+=s*(.06+.09*silk);
  const band=elbow.clone().lerp(wrist,.76);
  hand.position.copy(wrist);
  join(outer,shoulder,elbow);join(inner,elbow,band);join(cuff,band,wrist);
  const foot=new V(s*(.17+flight*(.48*r.span-.17)),-.87+.11*flight+.22*silk+.095*abs(stride)+bend,.02+.52*silk-.34*stride-.72*bend);
  boot.position.copy(foot);boot.rotation.x=flight*1.15;
  knee.position.lerpVectors(hip,foot,.49);knee.position.z+=.095+.12*silk-.095*flight+.9*bend;
  join(thigh,hip,knee.position);join(shin,knee.position,foot);
 }
 const collapse=landed?smooth((r.runout-.28)/1.4):0;
 canopy.root.visible=r.opening>.002&&collapse<1;
 if(canopy.root.visible){
  const spread=max(.022,smooth((r.opening-.24)/.76));
  canopy.root.scale.set(spread,max(.04,smooth(r.opening*1.95))*(1-.92*collapse),spread);
  canopy.root.position.z=-3.5*(1-r.opening)-collapse*4;
  for(const {cell,i} of canopy.cells){
   const brake=i>0?r.left:r.right;
   cell.position.set(5.2*sin(.153*i),1.25+5.2*cos(.153*i)-brake*.5*abs(i)/5,0);
   cell.rotation.set(.15*brake+.08*r.pitch,0,-i*.153);
  }
  for(const c of canopy.cords)join(c.line,c.bottom,c.top.clone().applyEuler(c.cell.rotation).add(c.cell.position));
 }
 shadow.visible=r.agl<38&&r.agl>=0;
 shadow.position.set(r.x,surface(r.x,r.z)+.19,r.z);
 shadow.scale.set(.5+r.opening*1.6,.33+r.opening,1);shadow.material.opacity=.37*(1-clamp(r.agl/38));
 model.smoke.update(r,waiting);
}
function smokePoint(r){
 const offset=(r.id?1:-1)*.46,angle=-r.roll*.53+r.spin;
 const dx=offset*cos(angle)-.14*sin(angle);
 return {x:r.x+dx*cos(r.yaw)-.74*sin(r.yaw),y:r.y+.14*cos(angle)+offset*sin(angle),
  z:r.z-.74*cos(r.yaw)-dx*sin(r.yaw),t:r.clock};
}
function smokeTrail(index){
 const count=780,geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*3),3);
 const age=new T.BufferAttribute(new Float32Array(count),1);
 geo.setAttribute('position',pos);geo.setAttribute('age',age);
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{ink:{value:new T.Color(palette[index])}},
 vertexShader:`attribute float age; varying float life;void main(){
  life=age;vec4 view=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*view;gl_PointSize=clamp((.21+7.2*age)*680./max(1.,-view.z),1.,135.);
 }`,fragmentShader:`uniform vec3 ink; varying float life; void main(){
  float d=length(gl_PointCoord-.5)*2.;
  gl_FragColor=vec4(mix(ink,vec3(1.),life*.17),(1.-smoothstep(.08,1.,d))*.45*(1.-life));
  #include <colorspace_fragment>
 }`});
 const trail=at(new T.Points(geo,material),scene);trail.frustumCulled=false;
 return {trail,update(r,waiting){
  let n=0,previous=r.phase==='wing'?smokePoint(r):null;
  if(!waiting)for(let i=r.path.length-1;i>=0&&n<count;i--){
   const p=r.path[i],now=r.clock+r.runout,a=(now-p.t)/5.5;
   if(a>1)break;
   if(a<0)continue;
   if(previous){
    const m=Math.ceil(hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z)/(.085+1.7*a));
    for(let j=0;j<m&&n<count;j++,n++){
     const f=j/m,u=(now-mix(previous.t,p.t,f))/5.5;
     pos.setXYZ(n,mix(previous.x,p.x,f)+u*(1.8+sin(u*58)),mix(previous.y,p.y,f)+u*(1.3+cos(u*81)),mix(previous.z,p.z,f));
     age.setX(n,u);
    }
   }
   previous=p;
  }
  geo.setDrawRange(0,n);age.needsUpdate=pos.needsUpdate=true;
 }};
}
const pilots=[makePilot(0),makePilot(1)];
