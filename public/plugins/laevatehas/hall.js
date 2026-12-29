// B2091: the hall itself: brick and steel, a crane on its rails, the slip with its blocks, steel and the engine as they come, benches and
// lamps, and the owner's office behind glass over the stores. Outside, the front on the harbour side of the real hall. The ship is sub-art.js,
// the people and what moves are index.js.
import {T,box,cyl,orb,lit,group,sign,batch} from '../../art.js'
import {place,glossy} from '../../furniture-model.js'
import {way} from '../../room-door.js'
import {LAMP,ROOM} from '../../lit-rules.js'
import {frame} from '../../venues.js'
import {yard,quay} from '../../yard-rules.js'
import {hall} from './hall-rules.js'

const R=Math.PI/2,{X,Z,H}=hall
const brick=0x9c5a42,brick2=0x8a4d3a,steel=0x48545e,dark=0x232a31,yellow=0xffc62b,concrete=0x8f918c,wood=0x8a5f3a,rust=0x8a4a32,navy=0x173a52
const NAVY='#173a52',GOLD='#ffd45a'

// ---- The harbour side. t: the tile that holds the gate.
export function* front(t,solid,cos=Math.cos(yard.a),sin=Math.sin(yard.a)){
  const y=t.height(yard.x,yard.z),g=group(t.g,yard.x,y,yard.z,yard.a),wall=-.62,at=(u,v)=>[yard.x+u*cos+v*sin,yard.z-u*sin+v*cos],low=(u,v)=>t.height(...at(u,v))-y
  g.name='Allveelaevahall';const block=(u,v,w,d,h)=>t.solids.push(solid(...at(u,v),w,d,y+h,yard.a))
  // u runs to the left as one looks at the wall from the water: the small door is there.
  const door=(yard.door.x-yard.x)*cos-(yard.door.z-yard.z)*sin,s=Math.sign(door)
  // The gate: two great leaves of planks under a brick arch, a lit strip of panes over them.
  box(g,dark,0,4.3,wall+.1,8.2,8.8,.16)
  for(const d of [-1,1]){ // the leaves themselves open: gates()
    box(g,brick,d*4.45,4.4,wall+.3,.95,9,.62);for(let i=0;i<9;i++)box(g,i%2?0xe6dcc6:brick2,d*4.45,.5+i,wall+.34,1.02,.34,.62);block(d*4.45,wall+.3,1,.7,9)
  }
  block(0,wall+.3,8.2,.75,9);block(door,wall+.24,3.2,.62,3.6) // one does not walk in there, and no camera looks out of it
  yield
  for(let i=0;i<6;i++)lit(g,0xffd994,ROOM,-3+i*1.2,7.9,wall+.28,1.02,1.1,.08)
  box(g,steel,0,8.95,wall+.35,10.2,.42,.7);box(g,navy,0,10.2,wall+.35,12.4,1.9,.3);box(g,yellow,0,9.2,wall+.42,12.4,.1,.3);box(g,yellow,0,11.2,wall+.42,12.4,.1,.3)
  sign(g,'ALLVEELAEVAHALL',0,10.2,wall+.53,11.6,1.35,NAVY,GOLD)
  for(const u of [-5.4,0,5.4]){box(g,steel,u,11.6,wall+.8,.08,.08,1);lit(g,0xffe7b0,LAMP,u,11.5,wall+1.25,.7,.12,.3)}
  // The door for people, with the firm's plate beside it (yard-launch.js) and an old porthole over it.
  box(g,brick,door,1.75,wall+.22,3.2,3.6,.44);box(g,navy,door,1.2,wall+.46,1.34,2.4,.08);box(g,yellow,door-.42*s,1.15,wall+.53,.07,.34,.06);lit(g,0xffd994,ROOM,door,1.75,wall+.51,.8,.7,.03)
  box(g,navy,door,2.98,wall+1,2.7,.14,1.5);lit(g,0xffe7b0,LAMP,door,2.88,wall+1,1.2,.05,.3);box(g,concrete,door,low(door,.4)+.02,wall+1,2.4,.12,1.7)
  yield
  // The slip: two rails over the quay down into the water, sleepers, the cradle's winch. Nothing on it stands higher than a kerb.
  const edge=quay+wall,n=9
  for(const d of [-1,1]){
    for(let i=0;i<n;i++){const a=wall+(edge-wall)*i/n,b=wall+(edge-wall)*(i+1)/n,h=low(d*1.35,a),k=low(d*1.35,b);box(g,0x5a626a,d*1.35,(h+k)/2+.05,(a+b)/2,.16,.12,Math.hypot(b-a,k-h)+.04).rotation.x=Math.atan2(h-k,b-a)}
    box(g,0x5a626a,d*1.35,low(d*1.35,edge)-.75,edge+4.2,.16,.12,9).rotation.x=.17
  }
  for(let v=.9;v<edge;v+=1.5)box(g,0x5d4630,0,low(0,v)+.015,v,3.5,.05,.34)
  box(g,concrete,0,low(0,edge)-.32,edge+.25,9,.8,.7)
  // Posts with a rope beside the slip, open where the quay path crosses it.
  for(const d of [-1,1])for(let i=0;i<3;i++){const v=2+i*2.1;cyl(g,yellow,d*5.2,low(d*5.2,v)+.42,v,.1,.84,.1);if(i<2)box(g,0xe9eef0,d*5.2,(low(d*5.2,v)+low(d*5.2,v+2.1))/2+.7,v+1.05,.03,.03,2.12).rotation.x=Math.atan2(low(d*5.2,v)-low(d*5.2,v+2.1),2.1)}
  // By the wall: an old propeller on a block, plates, a boiler, an anchor.
  const pu=14.2*s;box(g,concrete,pu,.3+low(pu,.6),.5,1.5,.6,1.2);for(let i=0;i<4;i++){const q=box(g,0xc8973a,pu+Math.cos(i*R+.4)*.55,1.65+Math.sin(i*R+.4)*.55,.5,1,.5,.1);q.rotation.z=i*R+.4;q.rotation.x=.3}cyl(g,0xb98a30,pu,1.65,.5,.36,.4,.36).rotation.x=R;block(pu,.5,1.5,1.2,2.2)
  const bu=17.6*s;for(let i=0;i<4;i++)box(g,i%2?0x8d969c:0x7a848b,bu,.1+i*.09+low(bu,.4),.4,2.6,.07,1.2+i*.05);cyl(g,rust,bu,.95+low(bu,.4),.35,.9,2.2,.9).rotation.z=R;block(bu,.4,2.7,1.3,1.4)
  for(const u of [-5,0,5,10*s,15*s])t.keep.push([...at(u,3),5.5]);for(const v of [8,13])t.keep.push([...at(0,v),5.5]);t.keep.push([...at(door,2),4])
  yield;batch(g)
}

// One leaf of the gate, its hinge at the origin; d: -1 or 1, which side of the middle it closes.
export function leaf(g,d){
  const o=group(g);box(o,0x2f5d73,-d*1.95,3.55,0,3.85,7.1,.16);for(let i=0;i<5;i++)box(o,0x3a6f88,-d*(.42+i*.76),3.55,.1,.64,6.9,.05)
  for(const v of [.7,3.5,6.4])box(o,0x24485a,-d*1.95,v,.15,3.75,.24,.07);box(o,0x24485a,-d*1.95,2.1,.14,.2,3.9,.06).rotation.z=d*.95;box(o,yellow,-d*3.6,1.4,.21,.08,.9,.08);batch(o);return o
}
export const gateAt={u:3.95,v:-.32} // the hinges

// ---- Inside.
const lamps=(g,list)=>{const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({fog:false}),list.length),q=new T.Matrix4(),s=new T.Matrix4(),c=new T.Color();list.forEach(([k,x,y,z,w,h,d,a=0],i)=>{m.setMatrixAt(i,q.makeRotationY(a).setPosition(x,y,z).multiply(s.makeScale(w,h,d)));m.setColorAt(i,c.setHex(k))});m.userData.own=true;m.name='Lambid';g.add(m)}
function panes(g,list){const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xcfe8ea,transparent:true,opacity:.13,depthWrite:false,fog:false}),list.length),q=new T.Matrix4();list.forEach(([x,y,z,w,h,d],i)=>m.setMatrixAt(i,q.makeScale(w,h,d).setPosition(x,y,z)));m.userData.own=true;m.name='Klaas';g.add(m)}

export function build(w,minutes=720){
  const g=group(w.root),lamp=[],glass=[],flat=(...a)=>box(g,...a),day=Math.max(0,Math.min(1,(Math.min(minutes-330,1290-minutes))/90))
  const sky=new T.Color(0x16243c).lerp(new T.Color(0xcfe6f4),day).getHex()
  w.lid={y:H-.2,back:-Z};w.shell={f:frame(0,Z-7.3,0),place:{kind:'kodu'},h:H,size:{half:X+.4,back:7.3-Z*2-.4}}
  // The floor: worn concrete in great plates, the slip down the middle, yellow lines to walk between.
  glossy(flat(0x83857f,0,-.1,0,X*2+.4,.2,Z*2+.4),'tile')
  for(let x=-X+4.25;x<X;x+=4.25)flat(0x6f716c,x,.001,0,.05,.004,Z*2);for(let z=-Z+4;z<Z;z+=4)flat(0x6f716c,0,.001,z,X*2,.004,.05)
  const {ship,gate,door,office:o,stairs:st}=hall
  flat(0x5b5d59,ship.x,.004,0,6.6,.006,Z*2);for(const d of [-1,1]){flat(yellow,ship.x+d*3.6,.008,0,.14,.006,Z*2);flat(0x59626a,ship.x+d*1.35,.06,0,.16,.12,Z*2)}
  for(let z=-Z+1;z<Z;z+=1.6)flat(0x5d4630,ship.x,.02,z,3.5,.04,.34)
  // Brick walls with piers, a band of high windows, steel trusses under a dark roof.
  const wall=(x,z,a,b)=>{w.wall(x,z,a,b,H,null);flat(brick,x,2.6,z,a,5.2,b);flat(0xcfc3ab,x,5.3,z,a+.06,.26,b+.06);flat(brick2,x,H-1.1,z,a,2.2,b)}
  wall(-X-.15,0,.3,Z*2);wall(X+.15,0,.3,Z*2);wall(0,-Z-.15,X*2+.6,.3)
  for(const d of [-1,1]){lamp.push([sky,d*(X+.2),7.6,0,.1,4.5,Z*2]);for(let z=-Z;z<=Z;z+=1.4)flat(steel,d*X,7.6,z,.14,4.5,z%4.2?.08:.2);for(const v of [6.6,8.3])flat(steel,d*X,v,0,.12,.08,Z*2)}
  lamp.push([sky,0,7.6,-Z-.2,X*2,4.5,.1]);for(let x=-X;x<=X;x+=1.7)flat(steel,x,7.6,-Z,.08,4.5,.14)
  for(let z=-Z+.2;z<=Z;z+=5.55)for(const d of [-1,1]){flat(brick2,d*(X-.3),H/2,z,.7,H,.8);w.wall(d*(X-.3),z,.7,.8,H,null)}
  // The water side: the great gate closed, its panes, the small door.
  w.wall(0,Z+.15,X*2+.6,.3,H,null)
  const part=(a,b,y0,y1,k=brick)=>flat(k,(a+b)/2,(y0+y1)/2,Z+.15,b-a,y1-y0,.3)
  part(-X,door.x-door.half,0,H);part(door.x+door.half,gate.x-gate.half,0,H);part(gate.x+gate.half,X,0,H);part(door.x-door.half,door.x+door.half,2.35,H);part(gate.x-gate.half,gate.x+gate.half,gate.top+1.2,H,brick2)
  flat(steel,gate.x,gate.top+.05,Z,gate.half*2+.8,.4,.5);lamp.push([sky,gate.x,gate.top+.75,Z+.2,gate.half*2,1.1,.06]);for(let i=0;i<=6;i++)flat(steel,gate.x-gate.half+i*gate.half/3,gate.top+.75,Z+.05,.1,1.1,.1)
  for(const d of [-1,1]){const x=gate.x+d*gate.half/2;flat(0x2f5d73,x,gate.top/2,Z+.02,gate.half-.06,gate.top,.14);for(let i=0;i<5;i++)flat(0x3a6f88,x-1.55+i*.78,gate.top/2,Z-.08,.64,gate.top-.3,.05);for(const v of [.6,4.2,7.8])flat(0x24485a,x,v,Z-.13,gate.half-.2,.28,.06);flat(yellow,gate.x+d*.3,1.5,Z-.2,.08,1,.1);flat(steel,gate.x+d*(gate.half+.18),gate.top/2,Z-.05,.36,gate.top,.4)}
  way(w,door.x,Z,Math.PI,{half:door.half,label:'KAILE',frame:navy,leaf:0x2f5d73,bg:NAVY,fg:GOLD})
  // Roof and trusses, hanging lamps between them.
  flat(0x2a3036,0,H+.1,0,X*2+.6,.2,Z*2+.6)
  for(let z=-Z+2.8;z<Z;z+=5.55){flat(steel,0,H-.35,z,X*2,.3,.24);flat(steel,0,H-1.15,z,X*2,.16,.18);for(let i=0;i<16;i++){const q=flat(steel,-X+1.06+i*2.125,H-.75,z,.1,1,.1);q.rotation.z=i%2?.95:-.95}}
  for(const x of [-6,ship.x,12])for(let z=-Z+5.5;z<Z;z+=5.55){flat(steel,x,H-1.35,z,.04,1.5,.04);cyl(g,navy,x,H-2.15,z,1.1,.34,1.1);lamp.push([0xfff0c8,x,H-2.35,z,.7,.05,.7])}
  // The crane's rails on brackets; the crane itself moves (index.js).
  for(const d of [-1,1]){flat(yellow,d*(X-.75),hall.crane-.35,0,.34,.42,Z*2);flat(steel,d*(X-.75),hall.crane-.1,0,.12,.1,Z*2)}
  // Keel blocks and the cradle the ship stands on, staging on both sides away from the welders.
  for(const z of [-6.5,-3.8,-1.1,1.6,4.3]){flat(0x6d5236,ship.x,.42,z,1.2,.72,.7);flat(0x8a6a45,ship.x,.86,z,.9,.18,.6)}
  for(const d of [-1,1]){flat(steel,ship.x+d*1.35,.26,-1,.3,.28,15);for(const z of [-6.5,-1.1,4.3]){const q=flat(yellow,ship.x+d*1.25,.95,z,.16,1.35,.3);q.rotation.z=-d*.35}}
  w.wall(ship.x,-.8,2.6,16.5,2.4,null)
  staging(w,g,ship.x+3.05,-5.4,5.6);staging(w,g,ship.x-3.05,-8,2.4)
  // The office over the stores: a brick block, a glass wall over the hall, the stairs along the wall.
  const mx=(o.x0+o.x1)/2,mz=(o.z0+o.z1)/2,wx=o.x1-o.x0,dz=o.z1-o.z0
  w.wall(mx,mz,wx,dz,o.floor-.1,null);flat(0xb9ab8d,mx,(o.floor-.2)/2,mz,wx,o.floor-.2,dz);flat(steel,mx,o.floor-.1,mz,wx+.3,.2,dz+.3);flat(yellow,o.x1+.16,o.floor-.1,mz,.03,.12,dz+.3)
  glossy(flat(0xa87a4c,mx,o.floor-.01,mz,wx-.1,.04,dz-.1),'wood')
  for(const [z,k] of [[-11,'LADU'],[-6,'TÖÖRIIDED'],[-1.4,'TEE JA KOHV']]){flat(0x5b4a3e,o.x1+.03,1.1,z,.08,2.2,1.3);flat(yellow,o.x1+.09,1.1,z+.45,.05,.26,.07);sign(g,k,o.x1+.09,2.5,z,2,.34,NAVY,GOLD).rotation.y=R}
  const gh=o.top-o.floor
  glass.push([o.x1,o.floor+gh/2,mz,.05,gh,dz],[(st.x+st.half+o.x1)/2,o.floor+gh/2,o.z1,o.x1-st.x-st.half,gh,.05])
  w.wall(o.x1,mz,.16,dz,o.top,null);w.wall((st.x+st.half+o.x1)/2,o.z1,o.x1-st.x-st.half,.16,o.top,null)
  for(let i=0;i<=6;i++)flat(navy,o.x1,o.floor+gh/2,o.z0+dz*i/6,.12,gh,.1);for(const v of [o.floor+.12,o.floor+1.05,o.top])flat(navy,o.x1,v,mz,.13,.1,dz)
  for(const u of [st.x+st.half,-12.6,o.x1])flat(navy,u,o.floor+gh/2,o.z1,.1,gh,.12);for(const v of [o.floor+1.05,o.top])flat(navy,(st.x+st.half+o.x1)/2,v,o.z1,o.x1-st.x-st.half,.1,.13)
  flat(0x39454d,mx,o.top+.12,mz,wx+.5,.2,dz+.5);for(const [x,z] of [[-13.7,-11],[-13.7,-6.6],[-13.7,-2.2]])lamp.push([0xfff0d0,x,o.top-.02,z,2.4,.06,.4])
  // Stairs: treads, a rail towards the hall.
  const n=18,run=(st.z1-st.z0)/n
  for(let i=0;i<n;i++)flat(i%2?0x6b757d:0x5f6971,st.x,(i+.5)*o.floor/n,st.z1-(i+.5)*run,st.half*2,o.floor/n+.08,run+.02)
  const sx=st.x+st.half+.05,len=Math.hypot(st.z1-st.z0,o.floor),tilt=Math.atan2(o.floor,st.z1-st.z0)
  for(const v of [.95,.5]){const q=flat(yellow,sx,o.floor/2+v,(st.z0+st.z1)/2,.07,.07,len);q.rotation.x=tilt}for(let i=0;i<=6;i++)flat(yellow,sx,i/6*o.floor+.5,st.z1-i/6*(st.z1-st.z0),.06,1,.06)
  w.wall(sx,(st.z0+st.z1)/2-.3,.12,st.z1-st.z0-.6,o.floor+1,null)
  officeRoom(w,g,lamp)
  workshop(w,g,lamp)
  batch(g);lamps(w.root,lamp);panes(w.root,glass)
}
function staging(w,g,x,z,long){
  for(const v of [-.5,.5])for(let i=0;i<=Math.round(long/2.4);i++)cyl(g,0xb9c0c4,x+v,2.1,z-long/2+i*long/Math.round(long/2.4),.07,4.2,.07)
  for(const y of [1.9,3.7]){box(g,wood,x,y,z,1.1,.07,long);for(const v of [-.5,.5])box(g,0xb9c0c4,x+v,y+.45>4?4.1:y+.45,z,.05,.05,long)}
  for(let i=0;i<7;i++)box(g,yellow,x,.3+i*.52,z+long/2+.06,.5,.05,.05);w.wall(x,z,1.1,long,1.6,null)
}
// The owner's place: a great desk with its back to the wall and its face to the glass, a table with a model, the chart and a sofa.
function officeRoom(w,g,lamp){
  const o=hall.office,y=o.floor,{x,z}=hall.desk,at=(name,q)=>place(g,name,{...q,y:y+(q.y||0)}),stop=(x,z,a,b,h)=>w.wall(x,z,a,b,y+h,null)
  box(g,navy,o.x0+.06,y+1.75,-5.7,.1,3.5,16.5);box(g,0xf0e6d0,-13.7,y+1.75,o.z0+.06,6.4,3.5,.1)
  at('rug',{x:x-.6,z,a:R,scale:[2.3,1,2],colours:{edge:0xd9b56a,field:navy,inner:0x24546e,fringe:0xd9b56a}})
  at('officedesk',{x,z,a:-R,scale:[1.05,.94,1.2],colours:{top:0x5a3420,panel:navy,body:0x744628,door:wood}});stop(x,z,1.1,3.2,.75)
  at('officechair',{x:x-1.35,z,a:R,scale:1.1,colours:{seat:0x7a3b22}})
  at('laptop',{x:x-.1,y:.8,z:z-.5,a:-R});at('mug',{x:x-.15,y:.8,z:z+.55,colours:{mug:yellow}});at('pile',{x:x+.05,y:.8,z:z+1.1,a:.4})
  sign(g,'KAPTEN',x+.56,y+.55,z,1.1,.24,NAVY,GOLD).rotation.y=R
  // The model of the first ship under a lamp.
  const tx=-12.4,tz=-9.4;at('showtable',{x:tx,z:tz,a:R});stop(tx,tz,1.3,2,.9);const m=group(g,tx,y+1.22,tz);cyl(m,0x3f7d5a,0,0,0,.34,1.5,.34).rotation.x=R;orb(m,0x3f7d5a,0,0,.75,.34,.34,.5);orb(m,0x3f7d5a,0,0,-.75,.3,.3,.6);box(m,0xe0b04a,0,.26,0,.14,.26,.36);cyl(m,0xe0b04a,0,.48,.05,.03,.3,.03);for(const v of [-.4,.4])box(m,wood,0,-.24,v,.1,.2,.1)
  lamp.push([0xffe6b8,tx,y+2.9,tz,.5,.05,.9])
  sign(g,'ESIMENE · 100 AASTAT TAGASI',tx+.68,y+.62,tz,1.7,.2,'#5a3420',GOLD).rotation.y=R
  at('sofa',{x:-15.9,z:-9.6,a:R,scale:[1.2,1,1.05],colours:{frame:0x24546e,seam:navy,soft:0x3a7f9e,pillow:yellow,leg:0x2a2420}});stop(-16,-9.6,1,2.3,.6);at('lamp',{x:-16.3,z:-7.7,scale:1.1,colours:{metal:0xd9b56a}})
  at('shelf',{x:-15.6,z:o.z0+.4,scale:[1.4,1.2,1],colours:{wood:0x5a3420,back:0x744628}});at('shelf',{x:-14,z:o.z0+.4,scale:[1.4,1.2,1],colours:{wood:0x5a3420,back:0x744628}});stop(-14.8,o.z0+.35,3.2,.6,2)
  at('bigplant',{x:-11.2,z:o.z0+.8,scale:1.2,colours:{pot:0xf0e6d0}});at('bigplant',{x:-11.2,z:1.7,scale:1.15,colours:{pot:0xf0e6d0}})
  // Charts of ships on the wall behind the desk.
  for(const [v,k] of [[-6.4,0xf26a3d],[-3.4,0xffc21a],[-.4,0x18508a]]){box(g,0xd9b56a,o.x0+.12,y+1.95,v,.05,1.3,2.3);box(g,0xf7f0df,o.x0+.15,y+1.95,v,.04,1.16,2.16);cyl(g,k,o.x0+.18,y+1.9,v,.32,1.5,.05).rotation.x=R;box(g,k,o.x0+.18,y+2.2,v-.05,.05,.26,.34);for(let i=0;i<4;i++)box(g,0x5a6a72,o.x0+.18,y+1.5+i*.07,v+.2,.02,.015,1.2-i*.2)}
}
// The right side and the back: racks, benches, a lathe, bottles of gas, crates.
function workshop(w,g,lamp){
  const bench=(x,z,a,k)=>{const o=group(g,x,0,z,a);for(const u of [-1.1,1.1])for(const v of [-.3,.3])box(o,steel,u,.42,v,.09,.84,.09);box(o,wood,0,.88,0,2.5,.1,.8);box(o,k,-.8,1.05,-.05,.5,.24,.3);box(o,steel,.2,.97,.1,.5,.06,.08);cyl(o,0xc9ced1,.8,1.05,0,.2,.24,.2);box(o,0x2d3a42,0,1.75,-.42,2.5,1.1,.06);for(let i=0;i<7;i++)box(o,[0xc9473b,0xc9ced1,yellow][i%3],-1+i*.33,1.75+(i%2)*.12,-.36,.07,.5,.05)}
  bench(-6.2,-Z+.65,0,0xc9473b);w.wall(-6.2,-Z+.65,2.6,.9,1,null);bench(-3,-Z+.65,0,0x3f7fb5);w.wall(-3,-Z+.65,2.6,.9,1,null)
  bench(X-.75,9.6,-R,0x3f9d6a);w.wall(X-.75,9.6,.9,2.6,1,null)
  // The lathe.
  const l=group(g,X-1.5,0,5.2,-R);box(l,0x3f6f5a,0,.45,0,3,.9,.8);box(l,0x4d8570,-1.1,1.2,0,.8,.7,.8);cyl(l,0xc9ced1,-.2,1.22,0,.3,1.4,.3).rotation.z=R;box(l,0x4d8570,1.1,1.1,0,.4,.5,.6);cyl(l,yellow,.5,1,.45,.3,.05,.3).rotation.x=R;lamp.push([0xfff0c8,X-1.5,1.9,5.9,.1,.1,.3]);w.wall(X-1.5,5.2,.9,3.1,1.5,null)
  // Gas in bottles, a barrel stove, a row of helmets and overalls.
  for(let i=0;i<5;i++){const x=9.4+i*.42;cyl(g,[0xc9473b,0x3f7fb5,0xe9eef0][i%3],x,.75,-Z+.4,.34,1.5,.34);orb(g,steel,x,1.55,-Z+.4,.2,.24,.2)}box(g,yellow,10.2,.9,-Z+.62,2.3,.08,.06);w.wall(10.2,-Z+.4,2.4,.6,1.5,null)
  for(let i=0;i<4;i++){const z=-3+i*.9+1;box(g,wood,o1,2.05,z,.05,.08,.08);orb(g,i%2?yellow:0xe9eef0,o1+.12,1.98,z,.32,.22,.36);box(g,i%2?0x2f6f8c:0xc96a2a,o1+.1,1.35,z,.16,.95,.5)}
  for(const [x,z,s,k] of [[8.4,11.6,1.1,0xa97c4d],[9.6,11.9,.9,0x8f673d],[8.8,11.7,.7,0xb98d5c]]){box(g,k,x,s/2+(s<.8?1.1:0),z,s,s,s)}w.wall(9,11.8,2.3,1.3,1.5,null)
  sign(g,'KIIVER PÄHE, VARBAD EEMALE',-8,3.3,Z-.03,3.6,.4,'#ffc62b','#1c2328').rotation.y=Math.PI
  sign(g,'ÄRA LASE KAJAKAT SISSE',X-.02,3.4,9.6,3.2,.38,'#e9eef0',NAVY).rotation.y=-R
  // Coffee for the staff under the office's stairs side.
  place(g,'plankbench',{x:-8.9,z:11.9,a:0,scale:1.05});w.wall(-8.9,11.9,1.9,.5,.5,null)
}
const o1=hall.office.x1+.08
export {rust,steel,yellow,concrete}
