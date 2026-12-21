'use strict';
const T=THREE, V=T.Vector3, $=id=>document.getElementById(id);
const renderer=new T.WebGLRenderer({canvas:$('ice'), antialias:true, powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(60, 1, 0.1, 1400);
const skyLight=new T.HemisphereLight(0xd9efff, 0x86aad8, 1.55), sun=new T.DirectionalLight(0xffefd6, 1.95);
sun.castShadow=true;
Object.assign(sun.shadow.camera, {left:-48, right:48, top:48, bottom:-48, near:1, far:180});
sun.shadow.mapSize.set(1536, 1536); sun.shadow.normalBias=0.025; sun.shadow.bias=-0.0002;
scene.add(skyLight, sun, sun.target);
scene.fog=new T.FogExp2(0xc4dcf7, 0.0018);

let seed=1;
function random(){seed=seed*16807%2147483647; return seed/2147483647;}
function at(o, p, x=0, y=0, z=0){p.add(o); o.position.set(x, y, z); return o;}
const group=(...a)=>at(new T.Group(), ...a);

const allMats=new Map();
const shapes={
 box:new T.BoxGeometry(),
 ball:new T.SphereGeometry(1, 12, 9),
 tube:new T.CylinderGeometry(1, 1, 1, 10),
 pine:new T.ConeGeometry(1, 1, 7),
 rock:new T.DodecahedronGeometry(1)
};
function mat(c){
 if(c&&c.isMaterial)return c;
 if(!allMats.has(c))allMats.set(c, new T.MeshLambertMaterial({color:c}));
 return allMats.get(c);
}
function shape(p, type, c, x, y, z, w, h, d){
 const o=at(new T.Mesh(shapes[type], mat(c)), p, x, y, z);
 o.scale.set(w, h, d); o.castShadow=o.receiveShadow=true; return o;
}
const box=(p, c, ...args)=>shape(p, 'box', c, ...args);
const ball=(p, c, ...args)=>shape(p, 'ball', c, ...args);
const tube=(p, c, x, y, z, r, h)=>shape(p, 'tube', c, x, y, z, r, h, r);

const navy=0x0b2443, red=0xff4432, white=0xf5fbff, teal=0x02c8c4, yellow=0xffbd24, azure=0x1465c8, steel=0x6f8dad;

// SnowWorld alpine sky dome
const sky=at(new T.Mesh(new T.SphereGeometry(980, 48, 36), new T.ShaderMaterial({
 side:T.BackSide, depthWrite:false, uniforms:{night:{value:0}},
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 ray;uniform float night;
 float hash(vec2 p){return fract(sin(dot(p,vec2(77.41,113.63)))*4813.31);}
 void main(){
  vec3 d=normalize(ray);
  float h=pow(smoothstep(-.22,.28,d.y),.64);
  vec3 day=mix(vec3(1.,.86,.69),vec3(.07,.45,.95),h);
  vec3 dusk=mix(vec3(.045,.108,.27),vec3(.002,.007,.04),h);
  float s=distance(d,normalize(vec3(-.46,.16,1.)));
  float star=hash(floor(d.xy*300.));
  dusk+=smoothstep(.997,1.,star)*.65*(1.-smoothstep(.05,.3,length(fract(d.xy*300.)-.5)));
  vec3 col=mix(day,dusk,night)+mix(vec3(.86,.51,.21),vec3(.08,.12,.28),night)*exp(-6.*s);
  col+=vec3(1.,.93,.82)*(1.-smoothstep(.031,.033,s));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`
})), scene);

// Distant alpine mountain skyline (shown on outdoor Long Track)
const peaks=group(scene);
const ridgeMaterials=[];
(function skyline(){
 seed=451;
 for(let row=0;row<3;row++){
  const xyz=[], rgb=[], n=180, radius=680-row*95, profiles=[];
  for(let j=0;j<n;j++){
   const a=j*tau/n;
   profiles.push(.25+sin(a*9+row*4)*.082+cos(a*17-row)*.058+.085*random()-row*.125);
  }
  function vert(i, k){
   const a=(i+sin(i*3.5+k)*.28+k*.47)*tau/n, r=radius-k*21;
   return [r*sin(a), radius*(profiles[i%n]*(1-k*.075)-k*.07+.04*sin(i*3+k)*Math.min(1, k)), r*cos(a)];
  }
  function tri(a, b, c, l){
   const light=sin(a[0]*.128+a[2]*.322)>.08;
   const color=new T.Color(l<1.6&&random()>.09 ? (light?0xf8fbff:0xafcce4) : (light?0x90acc9:0x6789aa));
   color.lerp(new T.Color(0xc5ddee), .38-row*.11+clamp(l*.045, 0, .44));
   for(const v of [a, b, c]){xyz.push(...v); rgb.push(...color.toArray());}
  }
  for(let i=0;i<n;i++)for(let k=0;k<10;k++){
   const a=vert(i, k), b=vert(i+1, k), c=vert(i, k+1), d=vert(i+1, k+1);
   tri(a, b, c, k); tri(b, d, c, k+.45);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  const m=new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide, fog:false});
  ridgeMaterials.push(m);
  at(new T.Mesh(g, m), peaks);
 }
 peaks.scale.y=0.56;
})();

let venue=null, owned=[];
function banner(parent, text, x, y, z, w, h, bg='#10284a', ink='white', detail=false){
 const canvas=document.createElement('canvas'); canvas.width=w<1?220:1024; canvas.height=160;
 const ctx=canvas.getContext('2d');
 if(bg!=='transparent'){ctx.fillStyle=bg; ctx.fillRect(0, 0, canvas.width, 160);}
 ctx.fillStyle=ink; ctx.textAlign='center'; ctx.textBaseline='middle';
 ctx.font='italic 1000 88px Arial';
 ctx.fillText(text, canvas.width*0.5, 86, detail?730:canvas.width-24);
 if(detail)for(const s of [0, 1])for(let i=0;i<3;i++)for(let j=0;j<4;j++)if((i+j)%2===0)ctx.fillRect(s*904+i*40, j*40, 40, 40);
 const tex=new T.CanvasTexture(canvas); tex.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshBasicMaterial({map:tex, side:T.DoubleSide, transparent:bg==='transparent'});
 const g=new T.PlaneGeometry(w, h);
 owned.push(m, tex, g);
 const mesh=at(new T.Mesh(g, m), parent, x, y, z);
 return mesh;
}

// Create a stadium-shaped ring mesh on the XZ plane at height y
function stadiumRibbon(parent, S, rInner, rOuter, y, material, segs=48){
 const pts=[], idx=[];
 const halfS=S/2;
 function sampleLoop(r){
  const out=[];
  // Finish straight (-r, -halfS -> +halfS)
  const ns=12;
  for(let i=0;i<ns;i++)out.push([-r, mix(-halfS, halfS, i/ns)]);
  // Turn 1
  for(let i=0;i<segs;i++){const th=i*PI/segs; out.push([-r*cos(th), halfS+r*sin(th)]);}
  // Backstretch (+r, +halfS -> -halfS)
  for(let i=0;i<ns;i++)out.push([r, mix(halfS, -halfS, i/ns)]);
  // Turn 2
  for(let i=0;i<segs;i++){const th=i*PI/segs; out.push([r*cos(th), -halfS-r*sin(th)]);}
  return out;
 }
 const inner=sampleLoop(rInner), outer=sampleLoop(rOuter);
 const n=inner.length;
 for(let i=0;i<n;i++){
  pts.push(inner[i][0], y, inner[i][1]);
  pts.push(outer[i][0], y, outer[i][1]);
  const next=(i+1)%n;
  const a=i*2, b=i*2+1, c=next*2, d=next*2+1;
  idx.push(a, c, b, b, c, d);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
 g.setIndex(idx); g.computeVertexNormals();
 owned.push(g);
 const m=at(new T.Mesh(g, material), parent);
 m.receiveShadow=true;
 return m;
}

function stadiumFilled(parent, S, rOuter, y, material, segs=48){
 const pts=[0, y, 0], idx=[];
 const halfS=S/2;
 const ring=[];
 for(let i=0;i<10;i++)ring.push([-rOuter, mix(-halfS, halfS, i/10)]);
 for(let i=0;i<segs;i++){const th=i*PI/segs; ring.push([-rOuter*cos(th), halfS+rOuter*sin(th)]);}
 for(let i=0;i<10;i++)ring.push([rOuter, mix(halfS, -halfS, i/10)]);
 for(let i=0;i<segs;i++){const th=i*PI/segs; ring.push([rOuter*cos(th), -halfS-rOuter*sin(th)]);}
 for(const p of ring)pts.push(p[0], y, p[1]);
 for(let i=0;i<ring.length;i++){
  const a=1+i, b=1+(i+1)%ring.length;
  idx.push(0, b, a);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
 g.setIndex(idx); g.computeVertexNormals();
 owned.push(g);
 const m=at(new T.Mesh(g, material), parent);
 m.receiveShadow=true;
 return m;
}

function buildVenue(track){
 if(venue){scene.remove(venue); venue=null;}
 for(const r of owned)r.dispose();
 owned=[];
 venue=group(scene);
 const staticBatch=group(venue);
 seed=track.type===0 ? 2026 : 4040;

 const sp=track.spec, S=track.S, R=track.R, halfS=track.halfS, W=sp.width;
 const isIndoor=sp.indoor;
 sky.visible=!isIndoor;
 peaks.visible=!isIndoor;

 // Glossy ice surface
 const iceMat=new T.MeshPhongMaterial({color:isIndoor?0xdcf1ff:0xd8eeff, shininess:92, specular:0x88c4ff});
 owned.push(iceMat);
 stadiumFilled(venue, S, R+W+0.2, 0, iceMat, 56);

 // Subtle painted ice lines & SnowWorld center logo
 const blueLineMat=new T.MeshBasicMaterial({color:0x1c79d4});
 const redLineMat=new T.MeshBasicMaterial({color:0xe83b2b});
 const cyanLineMat=new T.MeshBasicMaterial({color:0x10d4be});
 owned.push(blueLineMat, redLineMat, cyanLineMat);

 // Start / Finish line across the finish straight (z = 0, x from -R to -(R+W))
 const sfGeo=new T.PlaneGeometry(W, 0.28); owned.push(sfGeo);
 const sf=at(new T.Mesh(sfGeo, redLineMat), venue, -(R+W*0.5), 0.008, 0);
 sf.rotation.x=-PI/2;

 // Checkered finish tape accent
 for(let i=0;i<10;i++){
  box(staticBatch, i%2?white:navy, -(R+0.35+(W-0.7)*i/9), 0.006, 0.28, W/11, 0.01, 0.22);
 }

 // Center ice crest
 const crest=banner(venue, isIndoor?'SNOWWORLD  SHORT TRACK':'SNOWWORLD  400M OVAL', 0, 0.012, 0, isIndoor?11:26, isIndoor?2.2:5.2, '#cbe6fa', '#124680', false);
 crest.rotation.x=-PI/2;

 if(isIndoor){
  // --- SHORT TRACK INDOOR ARENA ---
  // Painted inner track guide line
  stadiumRibbon(venue, S, R-0.06, R+0.08, 0.007, blueLineMat, 48);
  stadiumRibbon(venue, S, R+W-0.18, R+W-0.02, 0.007, redLineMat, 48);

  // 7 rubber apex corner blocks on each turn (authentic Short Track markers!)
  for(const turn of [0, 1]){
   for(let j=0;j<7;j++){
    const th=mix(0.18, PI-0.18, j/6);
    const x=(turn===0 ? -1 : 1)*R*cos(th);
    const z=(turn===0 ? halfS+R*sin(th) : -halfS-R*sin(th));
    tube(staticBatch, j%2?0x111e33:0xff5a2c, x, 0.06, z, 0.22, 0.12);
    tube(staticBatch, white, x, 0.125, z, 0.12, 0.02);
   }
  }

  // Padded crash mats wrapping the outer perimeter (R + W)
  const padSegs=76;
  const padR=R+W+0.28;
  for(let i=0;i<padSegs;i++){
   const s0=track.innerLap*i/padSegs, s1=track.innerLap*(i+1)/padSegs;
   const p0=track.toWorld(s0, W+0.25), p1=track.toWorld(s1, W+0.25);
   const mx=(p0.x+p1.x)*0.5, mz=(p0.z+p1.z)*0.5;
   const segLen=hypot(p1.x-p0.x, p1.z-p0.z)+0.06;
   const ang=atan2(p1.x-p0.x, p1.z-p0.z);
   const col=i%4===0 ? red : i%2 ? 0x10448a : 0x175bb5;
   const pad=box(staticBatch, col, mx, 0.58, mz, 0.48, 1.16, segLen);
   pad.rotation.y=ang;
   const topRail=box(staticBatch, white, mx, 1.2, mz, 0.52, 0.1, segLen);
   topRail.rotation.y=ang;
  }

  // Arena concourse floor
  box(staticBatch, 0x1a2d44, 0, -0.35, 0, 84, 0.6, 114);

  // Stepped spectator stands on both sides and ends
  for(const side of [-1, 1]){
   for(let tier=0;tier<6;tier++){
    const x=side*(R+W+2.6+tier*1.35), y=0.6+tier*0.88;
    box(staticBatch, navy, x, y, 0, 1.3, 0.88, S+2*R+8);
    // Spectators
    for(let z=-(halfS+R);z<=halfS+R;z+=1.7){
     if(random()<0.22)continue;
     const col=[red, teal, white, azure, yellow, steel][Math.floor(random()*6)];
     box(staticBatch, col, x-side*0.1, y+0.82, z, 0.52, 0.85, 0.52);
     ball(staticBatch, random()>0.5?0xe7b393:0x1b3355, x-side*0.1, y+1.42, z, 0.22, 0.23, 0.22);
    }
   }
   // Arena side wall & banners
   const wallX=side*(R+W+11.4);
   box(staticBatch, 0x0f2138, wallX, 7.5, 0, 0.8, 15, S+2*R+24);
   const b=banner(venue, side<0?'SNOWWORLD ARENA':'SHORT TRACK CHAMPIONSHIP', wallX-side*0.5, 8.8, 0, 26, 3.0, '#103468', '#61f5da', true);
   b.rotation.y=side<0 ? PI/2 : -PI/2;
  }

  // End walls & overhead jumbotron scoreboard
  for(const end of [-1, 1]){
   const ez=end*(halfS+R+W+7.5);
   box(staticBatch, 0x0f2138, 0, 7.5, ez, 52, 15, 0.8);
   for(let tier=0;tier<5;tier++){
    box(staticBatch, navy, 0, 0.6+tier*0.85, ez-end*(6.2-tier*1.25), 34, 0.85, 1.25);
   }
   const eb=banner(venue, 'SNOWWORLD  SHORT TRACK', 0, 8.6, ez-end*0.5, 22, 2.8, '#0c264c', '#ffffff', true);
   if(end>0)eb.rotation.y=PI;
  }

  // Arena roof trusses & glowing overhead light fixtures
  for(let z=-28;z<=28;z+=14){
   box(staticBatch, 0x1c324d, 0, 14.2, z, 52, 0.55, 0.55);
   for(const lx of [-10, 0, 10]){
    box(staticBatch, 0xf2fbff, lx, 13.7, z, 4.2, 0.22, 0.9);
   }
  }
  box(staticBatch, 0x091628, 0, 15.1, 0, 56, 0.8, 86);

 }else{
  // --- LONG TRACK 400M ALPINE OUTDOOR OVAL ---
  // Snowy ground plane around the oval
  box(staticBatch, 0xd8ecfc, 0, -0.32, 0, 520, 0.5, 620);
  // Inner snow infield
  stadiumFilled(venue, S, R-0.35, 0.02, mat(0xeaf5ff), 44);

  // Authentic Inner Lane (white/blue) & Outer Lane (red) lines
  stadiumRibbon(venue, S, R-0.06, R+0.12, 0.008, blueLineMat, 56);
  stadiumRibbon(venue, S, R+4.0-0.08, R+4.0+0.08, 0.008, redLineMat, 56);
  stadiumRibbon(venue, S, R+8.0-0.08, R+8.0+0.10, 0.008, blueLineMat, 56);

  // Backstretch lane-switching crossing zone chevrons (section 2: x = +R..+(R+8), z from +halfS to -halfS)
  for(let z=halfS-10;z>=-halfS+10;z-=12){
   const c1=box(staticBatch, 0x11d8c2, R+4.0, 0.009, z, 2.8, 0.012, 0.35);
   c1.rotation.y=0.45;
   const c2=box(staticBatch, 0x11d8c2, R+4.0, 0.009, z-1.6, 2.8, 0.012, 0.35);
   c2.rotation.y=-0.45;
  }
  // Lane divider snow-markers on the turns & finish straight (NOT on backstretch crossing straight!)
  for(let i=0;i<18;i++){
   const th=mix(0.12, PI-0.12, i/17);
   for(const turn of [0, 1]){
    const x=(turn===0?-1:1)*(R+4.0)*cos(th);
    const z=(turn===0?halfS+(R+4.0)*sin(th):-halfS-(R+4.0)*sin(th));
    box(staticBatch, i%2?white:0xff6b44, x, 0.06, z, 0.28, 0.12, 0.72).rotation.y=turn===0?th:PI+th;
   }
  }
  for(let z=-halfS+6;z<=halfS-6;z+=10){
   box(staticBatch, white, -(R+4.0), 0.055, z, 0.24, 0.11, 0.75);
  }

  // Outer padded barrier around the 400 m oval
  const wallSegs=100;
  for(let i=0;i<wallSegs;i++){
   const p0=track.toWorld(track.innerLap*i/wallSegs, W+0.35);
   const p1=track.toWorld(track.innerLap*(i+1)/wallSegs, W+0.35);
   const mx=(p0.x+p1.x)*0.5, mz=(p0.z+p1.z)*0.5;
   const len=hypot(p1.x-p0.x, p1.z-p0.z)+0.08;
   const ang=atan2(p1.x-p0.x, p1.z-p0.z);
   box(staticBatch, i%5===0?red:0x154b96, mx, 0.52, mz, 0.45, 1.04, len).rotation.y=ang;
   box(staticBatch, white, mx, 1.08, mz, 0.5, 0.1, len).rotation.y=ang;
  }

  // Start / Finish gantry across finish straight
  const gx=-(R+W*0.5);
  for(const dx of [-W*0.54, W*0.54])box(staticBatch, navy, gx+dx, 3.3, 0, 0.5, 6.6, 0.5);
  const gBanner=banner(venue, 'SNOWWORLD  ·  FINISH', gx, 5.8, 0, W+1.6, 1.6, '#102c59', '#61f5da', true);
  gBanner.rotation.y=PI;

  // Backstretch "CROSSING STRAIGHT" sign
  const cx=R+W+3.2;
  for(const dz of [-4.5, 4.5])box(staticBatch, navy, cx, 2.2, dz, 0.35, 4.4, 0.35);
  const cSign=banner(venue, 'LANE CROSSING STRAIGHT', cx-0.25, 3.6, 0, 12, 1.8, '#0c274d', '#61f5da', false);
  cSign.rotation.y=-PI/2;

  // Grandstands along finish straight & floodlight towers
  for(let tier=0;tier<6;tier++){
   const x=-(R+W+3.2+tier*1.4), y=0.6+tier*0.9;
   box(staticBatch, navy, x, y, 0, 1.35, 0.9, S*0.86);
   for(let z=-halfS*0.78;z<=halfS*0.78;z+=2.2){
    if(random()<0.25)continue;
    const col=[red, teal, white, azure, yellow, steel][Math.floor(random()*6)];
    box(staticBatch, col, x+0.15, y+0.84, z, 0.54, 0.88, 0.54);
    ball(staticBatch, random()>0.5?0xe7b393:navy, x+0.15, y+1.45, z, 0.22, 0.23, 0.22);
   }
  }

  // Floodlight towers around the oval
  for(const [tx, tz] of [[-46, -42], [-46, 42], [46, -42], [46, 42], [0, 96], [0, -96]]){
   tube(staticBatch, steel, tx, 8.5, tz, 0.32, 17);
   box(staticBatch, navy, tx, 17.2, tz, 3.6, 1.3, 0.9);
   box(staticBatch, 0xfff2c2, tx, 17.2, tz, 3.2, 0.9, 1.0);
  }

  // Alpine pine trees around the perimeter
  function pine(x, z, h){
   tube(staticBatch, 0x523e38, x, h*0.22, z, h*0.045, h*0.44);
   const green=random()>0.5?0x174758:0x0e384c;
   for(let l=0;l<3;l++){
    const r=(0.24-0.045*l)*h, b=h*(0.36+0.20*l);
    shape(staticBatch, 'pine', green, x, b, z, r, 0.44*h, r);
    shape(staticBatch, 'pine', l===2?white:0xd8edff, x, b+h*0.055, z, r*0.87, 0.38*h, r*0.87);
   }
  }
  for(let i=0;i<260;i++){
   const ang=random()*tau, dist=56+random()*160;
   const x=cos(ang)*dist*0.95, z=sin(ang)*dist*1.45;
   const p=track.project(x, z);
   if(p.off<W+16&&abs(x)<R+W+22&&abs(z)<halfS+R+W+18)continue;
   pine(x, z, 5+random()*10);
  }
 }

 // Merge staticBatch into instanced meshes per primitive shape for crisp 60+ fps
 staticBatch.updateMatrixWorld(true);
 for(const geo of Object.values(shapes)){
  const objs=staticBatch.children.filter(o=>o.geometry===geo);
  if(!objs.length)continue;
  const g=geo===shapes.ball ? new T.SphereGeometry(1, 6, 5) : geo;
  const m=new T.MeshLambertMaterial();
  const inst=at(new T.InstancedMesh(g, m, objs.length), venue);
  objs.forEach((o, i)=>{inst.setMatrixAt(i, o.matrixWorld); inst.setColorAt(i, o.material.color);});
  inst.castShadow=true; inst.receiveShadow=true; inst.frustumCulled=false;
  owned.push(m);
  if(g!==geo)owned.push(g);
 }
 venue.remove(staticBatch); staticBatch.clear();
}

function lighting(night, indoor){
 sky.material.uniforms.night.value=night ? 1 : 0;
 if(indoor){
  scene.background=new T.Color(night ? 0x081324 : 0x102238);
  scene.fog.color.setHex(night ? 0x09162a : 0x162d49);
  scene.fog.density=0.0022;
  skyLight.color.setHex(night ? 0x9ec8ff : 0xeef7ff);
  skyLight.groundColor.setHex(0x4b6e99);
  skyLight.intensity=night ? 1.15 : 1.72;
  sun.color.setHex(night ? 0xcce4ff : 0xffffff);
  sun.intensity=night ? 1.45 : 1.85;
  sun.position.set(16, 36, 18);
 }else{
  scene.background=null;
  scene.fog.color.setHex(night ? 0x0b1a33 : 0xc4dcf7);
  scene.fog.density=night ? 0.0024 : 0.0014;
  skyLight.color.setHex(night ? 0x456b9c : 0xd9efff);
  skyLight.groundColor.setHex(night ? 0x1c3252 : 0x86aad8);
  skyLight.intensity=night ? 0.92 : 1.58;
  sun.color.setHex(night ? 0xbad8ff : 0xffefd6);
  sun.intensity=night ? 1.18 : 2.02;
  sun.position.set(-42, 54, 65);
  for(const m of ridgeMaterials)m.color.setHex(night ? 0x263f66 : 0xffffff);
 }
}
