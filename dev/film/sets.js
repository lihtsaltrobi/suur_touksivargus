// B1999: the film's sets that a chapter shares with others: the inside of the old tram as it drives through the real town, the tunnel at
// night, a shelter with a poster, and small things seen close (a hand, a card, a lock, a blanket). On top of stage.js.
import {T,canvas,box,cyl,orb,thing,light,sprite,y,path,mix,smooth,clamp} from '/__trailer/__V__-stage.js'
import {cabins,gap} from '/buswalk-rules.js'
import {furnish} from '/bus-cabin.js'
import {town} from '/game.js'

const {sin,cos,PI,min,max,floor,abs}=Math
const drawn=(w,h,f)=>{const c=canvas(w,h);f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const plane=(g,w,h,map,x,Y,z,a=0,o={})=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.8,...o}));m.position.set(x,Y,z);m.rotation.y=a;m.userData.flat=true;g.add(m);return m}
// A frame of its own in the world: at(x to the right, y up, z back) → [x,y,z]; spot() the same as {x,y,z} for people.
export function frameOf(o,Y){const c=cos(o.a),s=sin(o.a),at=(x,h,z)=>[o.x+x*c+z*s,Y+h,o.z-x*s+z*c];return {a:o.a,y:Y,at,spot:(x,h,z)=>{const q=at(x,h,z);return {x:q[0],y:q[1],z:q[2]}},cam:(a,b,fov=40)=>({at:at(...a),look:at(...b),fov})}}

// ---- The tram. line(ref,to): its real way through the town.
const ways=new Map()
export function line(ref,to){const k=ref+to;if(!ways.has(k)){const r=town.transit.network.routes.find(r=>r.ref===ref&&r.to===to),pts=[];for(const p of r.line){const q=[p[0],p[1]],l=pts.at(-1);if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>1)pts.push(q)}ways.set(k,path(pts,6))}return ways.get(k)}
export const CAB=cabins.old
// The inside with its middle s metres along the way; the shell is not drawn, the town goes by the windows. warm: the lamps' colour.
export function saloon(way,s,t,{warm=[.8,.68,.52],speed=0,lamps=1}={}){
  const q=way.at(s),f=frameOf(q,y(q.x,q.z)),g=thing('salong',g=>{
    const parts=[0,1].map(i=>{const p=new T.Group();p.position.z=i*(CAB.L+gap);g.add(p);return p}),made=furnish({parts,kind:4,k:{}},CAB)
    made.tell('2  Kopli','Kopli');g.traverse(m=>{if(m.isMesh){m.userData.flat=true;m.material.userData.base??=m.material.color.clone()}})
    // The driver seen from behind is Helve: her white hair over the cap.
    orb(parts[0],0xe8e6e0,0,CAB.floor+1.4,CAB.cab.z-.05,.15,.14,.16);orb(parts[0],0xe8e6e0,0,CAB.floor+1.58,CAB.cab.z-.02,.08,.07,.08)
  })
  g.position.set(q.x,f.y,q.z);g.rotation.y=q.a
  g.traverse(m=>{if(m.isMesh&&m.material.userData.base&&!m.material.map?.isCanvasTexture){const b=m.material.userData.base,k=m.material.vertexColors&&!m.material.transparent?warm:[1,1,1];m.material.color.setRGB(b.r*k[0],b.g*k[1],b.b*k[2])}})
  // The ceiling's light on the people, and a street lamp that goes by outside every 26 metres.
  if(lamps){light(f.at(0,2.45,-.6),0xffe2b0,3.2,7);light(f.at(0,2.45,3),0xffe2b0,3.2,7)
    if(speed){const u=((s/26)%1+1)%1,k=sin(PI*u);light(f.at(2.7,2.7,mix(-9,9,u)),0xffb566,7*k*k,8)}}
  return f
}
// Snow outside the windows, going back past the tram.
export function outside(f,t,speed,n=420){
  const g=thing('aknalumi',g=>{const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));const m=new T.Points(q,new T.PointsMaterial({color:0xc7d2e6,size:.035,transparent:true,opacity:.75,depthWrite:false}));m.frustumCulled=false;m.userData.flat=true;g.add(m)})
  const p=g.children[0].geometry.attributes.position,r=i=>{const v=sin(i*91.7)*43758.5453;return v-floor(v)}
  for(let i=0;i<n;i++){const side=i%2?1:-1,x=side*(1.6+6*r(i)**1.5),h=(((r(i+.3)*5-t*(.8+.5*r(i+.7)))%5)+5)%5,z=(((r(i+.5)*24+t*speed)%24)+24)%24-10;p.setXYZ(i,...f.at(x,h,z))}
  p.needsUpdate=true
}
// ---- Scooter 0471 under a blanket. glow: its lamp through the wool.
const wool=()=>drawn(128,128,(q,w,h)=>{q.fillStyle='#7a4034';q.fillRect(0,0,w,h);for(const [c,a,b] of [['#c9a45a',18,10],['#31485e',52,20],['#c9a45a',92,6]]){q.globalAlpha=.75;q.fillStyle=c;q.fillRect(a,0,b,h);q.fillRect(0,a,w,b)}q.globalAlpha=1})
export function blanket(name,at,a,{glow=0}={}){
  const g=thing(name,g=>{
    const map=wool();map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(4,2)
    const n=26,top=[],pos=[],uv=[],index=[] // over the handlebar (wide), down to the deck (long)
    const ring=(h,rx,rz,cz,wob)=>{for(let i=0;i<=n;i++){const u=i/n*2*PI,w=1+wob*sin(u*7)+wob*.6*sin(u*11+1);pos.push(cos(u)*rx*w,h,cz+sin(u)*rz*w);uv.push(i/n,h)}}
    ring(1.235,.02,.02,-.42,0);ring(1.225,.31,.05,-.42,.01);ring(1.15,.345,.085,-.42,.05);ring(.95,.24,.12,-.37,.1);ring(.6,.19,.26,-.2,.12);ring(.36,.2,.5,-.03,.1)
    for(let k=0;k<5;k++)for(let i=0;i<n;i++){const a=k*(n+1)+i,b=a+n+1;index.push(a,b,a+1,b,b+1,a+1)}
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));q.setIndex(index);q.computeVertexNormals()
    const m=new T.Mesh(q,new T.MeshStandardMaterial({map,roughness:1,side:T.DoubleSide,emissive:0xffd9a0,emissiveIntensity:0,emissiveMap:map}));m.name='vill';g.add(m)
    for(const z of [-.52,.5]){cyl(g,0x15181d,0,.13,z,.13,.06,.13).rotation.z=PI/2;cyl(g,0x8b929b,0,.13,z,.06,.07,.06).rotation.z=PI/2}box(g,0x2a2f36,0,.2,0,.17,.07,.9)
    const l=sprite(g,0xffe2ab,0,true);l.name='kuma';l.position.set(0,1.08,-.6)
  })
  g.position.set(...at);g.rotation.y=a;g.getObjectByName('vill').material.emissiveIntensity=.5*glow;const l=g.getObjectByName('kuma');l.material.opacity=.55*glow;l.scale.setScalar(.3);return g
}
// ---- A bicycle lock: a coiled cable in a ring with its block.
export function lock(name,at,r=.075,turn=[0,0,0],shut=1){
  const g=thing(name,g=>{const m=new T.Mesh(new T.TorusGeometry(1,.16,8,28,PI*1.86),new T.MeshStandardMaterial({color:0x20252d,roughness:.45}));m.rotation.x=PI/2;m.name='tross';g.add(m);const b=box(g,0xe0a526,1.02,0,.1,.55,.42,.62);b.name='plokk';box(g,0x20252d,1.3,0,.1,.04,.18,.2)})
  g.position.set(...at);g.scale.setScalar(r);g.rotation.set(...turn);return g
}
// ---- A hand seen close, palm up or its back up, with a sleeve. text: what is written on it.
export function bigHand(name,at,a,{skin=0xd9a07c,sleeve=0x2f7d4a,text='',card=false,tilt=0,roll=0}={}){
  const g=thing(name,g=>{
    const s=new T.MeshStandardMaterial({color:skin,roughness:.8,flatShading:true}),lump=(x,Y,z,w,h,d,ry=0,rx=0)=>{const q=new T.CapsuleGeometry(.5,.9,3,7);q.rotateX(PI/2);const m=new T.Mesh(q,s);m.scale.set(w,h,d/1.9);m.position.set(x,Y,z);m.rotation.set(rx,ry,0,'YXZ');g.add(m);return m}
    lump(0,0,-.004,.09,.036,.118);for(const [i,l] of [[0,.062],[1,.072],[2,.068],[3,.052]]){const x=-.031+i*.0208;lump(x,.001,-.036-l*.32,.0205,.02,l*.95,-(i-1.5)*.07,.08);lump(x+(i-1.5)*.004,.006,-.036-l*.94,.0185,.0175,l*.66,-(i-1.5)*.07,.2)}
    lump(-.046,.004,.0,.026,.026,.075,.75,.1);lump(-.068,.009,-.032,.021,.021,.055,.35,.2)
    lump(0,-.001,.083,.054,.04,.1);const c=cyl(g,sleeve,0,0,.2,.043,.19,.043);c.rotation.x=PI/2;const k=cyl(g,new T.Color(sleeve).multiplyScalar(.7).getHex(),0,0,.112,.046,.024,.046);k.rotation.x=PI/2
    if(text)plane(g,.072,.036,drawn(512,256,q=>{q.clearRect(0,0,512,256);q.save();q.translate(60,40);q.rotate(-.05);q.strokeStyle='#1c2a6b';q.lineWidth=13;q.lineCap=q.lineJoin='round'
      const pen={2:[[8,40],[22,14],[50,12],[60,38],[40,80],[6,136],[34,130],[66,138]],4:[[44,10],[26,56],[6,96],[70,90],null,[54,60],[50,142]],1:[[10,44],[36,10],[32,140]],'.':[[4,134],[8,136]]};let x=0
      for(const c of text){q.beginPath();let up=true;for(const v of pen[c]){if(!v){up=true;continue}up?q.moveTo(x+v[0],v[1]):q.lineTo(x+v[0],v[1]);up=false}q.stroke();x+=c==='.'?34:c==='1'?66:88}
      q.restore()}),.002,.0185,.006,0,{transparent:true}).rotation.set(-PI/2,0,0)
    if(card){const c=box(g,0x0b0d10,.002,.024,-.012,.032,.004,.044);c.name='kaart';box(g,0xd8b24a,.002,.0265,-.026,.022,.001,.007);box(g,0x3c4552,.002,.0265,-.004,.022,.001,.018)}
  })
  g.position.set(...at);g.rotation.set(tilt,a,roll,'YXZ');return g
}
// ---- A shelter at a tram stop, its front to -z: glass, a bench, a light, the clock and the poster of the missing woman.
export const poster=()=>drawn(512,724,(q,w,h)=>{
  q.fillStyle='#f3efe4';q.fillRect(0,0,w,h);q.fillStyle='#b3261e';q.fillRect(0,0,w,118);q.fillStyle='#fff';q.font='800 92px DM, Liberation Sans';q.textAlign='center';q.textBaseline='middle';q.fillText('KADUNUD',w/2,64,470)
  q.fillStyle='#b9c4cf';q.fillRect(56,142,400,392);q.save();q.beginPath();q.rect(56,142,400,392);q.clip()
  q.fillStyle='#4a2f22';q.beginPath();q.ellipse(256,326,112,132,0,0,7);q.fill();q.fillRect(146,330,220,130) // hair
  q.fillStyle='#a63a32';q.beginPath();q.moveTo(96,540);q.quadraticCurveTo(120,440,216,432);q.lineTo(296,432);q.quadraticCurveTo(392,440,416,540);q.fill()
  q.fillStyle='#d9a07c';q.fillRect(228,396,56,60);q.beginPath();q.ellipse(256,340,76,94,0,0,7);q.fill();q.fillStyle='#4a2f22';q.beginPath();q.moveTo(176,318);q.quadraticCurveTo(236,232,340,318);q.quadraticCurveTo(330,214,256,216);q.quadraticCurveTo(180,214,176,318);q.fill()
  q.strokeStyle='#1d2229';q.lineWidth=7;for(const x of [222,290]){q.strokeRect(x-27,322,54,40);q.fillStyle='#1d2229';q.beginPath();q.arc(x,342,8,0,7);q.fill()}q.beginPath();q.moveTo(249,338);q.lineTo(263,338);q.stroke()
  q.strokeStyle='#8d4b38';q.lineWidth=6;q.beginPath();q.moveTo(236,398);q.quadraticCurveTo(256,406,278,396);q.stroke();q.restore()
  q.fillStyle='#14181f';q.font='800 62px DM, Liberation Sans';q.fillText('Liis Kuusk, 35',w/2,584,440);q.font='500 33px DM, Liberation Sans';q.fillText('Punane mantel, prillid.',w/2,640,440);q.fillText('Kes nägi? Helista 112.',w/2,684,440)})
export function shelter(name,at,a,{clock='',on=1}={}){
  const g=thing(name,g=>{
    const steel=0x3d4a55;box(g,steel,0,2.5,.1,3.5,.1,1.7);orb(g,0xeef3fa,0,2.58,.1,1.72,.1,.84)
    for(const x of [-1.68,1.68])for(const z of [-.62,.88])box(g,steel,x,1.25,z,.07,2.5,.07)
    const glass=new T.MeshStandardMaterial({color:0xa9c4d4,transparent:true,opacity:.22,roughness:.2,depthWrite:false,side:T.DoubleSide});for(const [x,z,w,r] of [[0,.9,3.3,0],[-1.68,.13,1.45,PI/2],[1.68,.13,1.45,PI/2]]){const m=new T.Mesh(new T.PlaneGeometry(w,1.95),glass);m.position.set(x,1.3,z);m.rotation.y=r;m.userData.flat=true;g.add(m)}
    for(const x of [-.56,.56])box(g,steel,x,1.3,.9,.04,1.95,.04)
    for(let i=0;i<3;i++)box(g,0xa8672f,-.25,.5,.46+i*.13,2,.05,.11);for(const x of [-1.05,.55])box(g,steel,x,.25,.6,.07,.5,.32)
    box(g,steel,1.12,1.42,.86,.74,1.0,.05);plane(g,.66,.934,poster(),1.12,1.42,.83,PI)
    const l=new T.Mesh(new T.BoxGeometry(2.4,.04,.12),new T.MeshBasicMaterial({color:0xfff0cf}));l.position.set(0,2.43,.1);l.userData.flat=true;g.add(l)
    box(g,0x15181d,-1.0,2.18,-.62,1.1,.34,.1)
    const c=canvas(512,144);const m=new T.Mesh(new T.PlaneGeometry(1.0,.28),new T.MeshBasicMaterial({map:new T.CanvasTexture(c)}));m.material.map.colorSpace=T.SRGBColorSpace;m.position.set(-1.0,2.18,-.675);m.rotation.y=PI;m.name='kell';m.userData.flat=true;g.add(m)
  })
  const m=g.getObjectByName('kell'),k=clock||'';if(m.userData.said!==k){m.userData.said=k;const c=m.material.map.image,q=c.getContext('2d');q.fillStyle='#0b0e13';q.fillRect(0,0,512,144);q.fillStyle='#ffb21e';q.textBaseline='middle';q.textAlign='left';q.font='700 54px DM, Liberation Sans';q.fillText('2  Kopli',22,74,250);q.font='800 92px DM, Liberation Sans';q.textAlign='right';q.fillText(k,494,76);m.material.map.needsUpdate=true}
  g.position.set(...at);g.rotation.y=a;return g
}
// ---- The tunnel by the railway station at night: a tiled tube 26 metres long under the ground, along its own z, its floor at 0.
const tiles=(w,h,base,line,band)=>{const t=drawn(256,256,q=>{q.fillStyle=base;q.fillRect(0,0,256,256);for(let i=0;i<8;i++)for(let j=0;j<8;j++){const v=((i*7+j*13)%5-2)*3;q.fillStyle=`rgba(${v>0?'255,255,255':'0,0,0'},${abs(v)/90})`;q.fillRect(i*32,j*32,32,32)}q.strokeStyle=line;q.lineWidth=2;for(let i=0;i<=8;i++){q.beginPath();q.moveTo(i*32,0);q.lineTo(i*32,256);q.moveTo(0,i*32);q.lineTo(256,i*32);q.stroke()}});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(w,h);return t}
export function tunnel(o,depth=34){
  const Y=y(o.x,o.z)-depth,f=frameOf(o,Y),g=thing('tunnel',g=>{
    const W=2.1,H=2.7,L=26,wall=new T.MeshStandardMaterial({map:tiles(L/1.2,H/1.2,'#cfc9b4','#a39d88'),roughness:.45}),ground=new T.MeshStandardMaterial({map:tiles(W*2/2,L/2,'#6f7176','#54565b'),roughness:.7}),roof=new T.MeshStandardMaterial({color:0x8f8d84,roughness:.95})
    const put=(w,h,m,x,Yy,z,rx,ry)=>{const q=new T.Mesh(new T.PlaneGeometry(w,h),m);q.position.set(x,Yy,z);q.rotation.set(rx,ry,0,'YXZ');q.receiveShadow=true;q.userData.flat=true;g.add(q)}
    put(L,H,wall,-W,H/2,0,0,PI/2);put(L,H,wall,W,H/2,0,0,-PI/2);put(2*W,L,ground,0,0,0,-PI/2,0);put(2*W,L,roof,0,H,0,PI/2,0)
    for(const d of [-1,1]){box(g,0x2f5a4a,d*(W-.015),1.02,0,.03,.14,L);box(g,0x3a3d42,d*(W-.03),.07,0,.06,.14,L);cyl(g,0x5a5c5e,d*(W-.16),H-.12,0,.05,L,.05).rotation.x=PI/2}
    for(let i=0;i<5;i++){const on=i!==1&&i!==3,z=-10+i*5;box(g,0x2b2e33,.0,H-.04,z,.26,.07,1.3);const m=new T.Mesh(new T.BoxGeometry(.16,.03,1.2),new T.MeshBasicMaterial({color:on?0xfff0c8:0x4a4c50}));m.position.set(0,H-.085,z);m.userData.flat=true;g.add(m)}
    // The ends: steps up into the night.
    for(const d of [-1,1]){for(let i=0;i<9;i++)box(g,0x77797c,0,.08+i*.16,d*(L/2+.15+i*.3),2*W,.16+i*.02,.3);const m=new T.Mesh(new T.PlaneGeometry(2*W,H),new T.MeshBasicMaterial({color:0x1b2338}));m.position.set(0,H/2+.2,d*(L/2+2.4));m.rotation.y=d>0?PI:0;m.userData.flat=true;g.add(m);box(g,0x8f8d84,0,H+.35,d*(L/2+1.2),2*W,.7,2.6);for(const e of [-1,1])box(g,0xb7b19d,e*(W+.05),H/2+.3,d*(L/2+1.3),.1,H+.6,2.8)}
    // The musician's corner: a folding chair, a jar, the accordion in its cloth.
    box(g,0x7a4a2a,1.55,.45,4.6,.42,.05,.42);for(const [x,z] of [[1.38,4.43],[1.72,4.43],[1.38,4.77],[1.72,4.77]])cyl(g,0x3b3d40,x,.22,z,.015,.44,.015);box(g,0x3b3d40,1.75,.75,4.6,.04,.6,.4)
    box(g,0x7c1f22,1.5,.68,4.6,.2,.38,.3);for(let i=0;i<5;i++)box(g,i%2?0x1b1b1d:0xe9e2d2,1.4-i*.018,.68,4.6,.012,.34,.27);cyl(g,0xb9d2d8,1.15,.09,4.3,.06,.18,.06)
  })
  g.position.set(o.x,Y,o.z);g.rotation.y=o.a;return f
}
// What the card remembers, thrown on the wall: a street from above, the scooters' dots in a stream, one yellow dot against them.
// t: seconds of the memory; they meet at `hit`. w: the picture's width in metres.
export function memory(f,x,h,z,t,{w=3,k=1,hit=9,turn=PI/2}={}){
  const g=thing('mälu',g=>{const c=canvas(1024,576);const m=new T.Mesh(new T.PlaneGeometry(1,.5625),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false}));m.material.map.colorSpace=T.SRGBColorSpace;m.name='pilt';m.userData.flat=true;m.renderOrder=3;g.add(m)}),m=g.children[0]
  g.position.set(...f.at(x,h,z));g.rotation.y=f.a+turn;g.scale.set(w,w,1);m.material.opacity=.86*k
  if(m.userData.t===t)return;m.userData.t=t
  const q=m.material.map.image.getContext('2d'),W=1024,H=576,road=u=>[u*1024,300+70*sin(u*3.4-.6)] // u 0..1 along the street, right to left they come
  q.globalCompositeOperation='source-over';q.fillStyle='#07222a';q.fillRect(0,0,W,H);q.strokeStyle='#1d6f78';q.lineCap='round'
  const street=(p,wide,a)=>{q.globalAlpha=a;for(const [c,b] of [['#1a5a63',wide],['#04161a',wide-5]]){q.strokeStyle=c;q.lineWidth=b;q.beginPath();p.forEach((v,i)=>i?q.lineTo(...v):q.moveTo(...v));q.stroke()}}
  for(const p of [[[180,0],[232,576]],[[610,0],[560,576]],[[860,0],[905,576]],[[0,110],[1024,60]],[[0,505],[1024,520]]])street(p,20,.8)
  street(Array.from({length:40},(_,i)=>road(i/39)),46,1)
  q.globalAlpha=.55;q.fillStyle='#0e343a';for(let i=0;i<34;i++){const a=(i*197)%1000,b=(i*331)%560;if(abs(b-road(a/1024)[1])>66)q.fillRect(a,b,34+(i*17)%40,24+(i*29)%30)}
  const dot=(p,r,c,a=1)=>{q.globalAlpha=a;const e=q.createRadialGradient(...p,0,...p,r*3.2);e.addColorStop(0,c);e.addColorStop(.3,c);e.addColorStop(.34,c+'66');e.addColorStop(1,c+'00');q.fillStyle=e;q.fillRect(p[0]-r*4,p[1]-r*4,r*8,r*8)}
  q.globalCompositeOperation='lighter'
  const meet=.46,own=min(meet,meet-.034*(hit-t)) // the yellow one walks from the left
  for(let i=0;i<24;i++){const r=v=>{const e=sin(v*57.3+i*12.9)*4375.5;return e-floor(e)},u=meet+(hit-t)*.115+(i?.012+i*.034+.012*r(1):0);if(u<-.05||u>1.05)continue;const p=road(u);p[1]+=i?(r(2)-.5)*30*(u<meet+.05&&u>meet-.05&&abs(r(2)-.5)<.25?1.8:1):0;dot(p,i?7:9,i?'#46e08a':'#8dffc0')}
  const fall=smooth((t-hit)/.8);dot(road(own),mix(10,8,fall),fall<.5?'#ffd34a':'#ff6a3c',mix(1,.55+.12*sin(t*2.2),fall))
  if(t>hit&&t<hit+.9){const u=(t-hit)/.9;q.globalAlpha=1-u;q.strokeStyle='#ffb48a';q.lineWidth=3;q.beginPath();q.arc(...road(meet),12+70*u,0,7);q.stroke()}
  q.globalAlpha=1;q.globalCompositeOperation='destination-in';const e=q.createRadialGradient(W/2,H/2,H*.36,W/2,H/2,W*.56);e.addColorStop(0,'#000');e.addColorStop(1,'#0000');q.fillStyle=e;q.fillRect(0,0,W,H);q.globalCompositeOperation='source-over'
  m.material.map.needsUpdate=true
}
