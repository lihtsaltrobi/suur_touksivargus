// B2232: the car workshop itself: the front in the long side of an old corrugated hall, with a big gate and a small door, and the room: bays with
// lifts in a row, a desk where the customers stand, a workbench under a wall of tools, a shelf for parts. What changes with the owner's workshop
// (cars, lifts, parts, equipment, people) is life.js; the owner's own name over the front is repair-street.js.
import {box,cyl,orb,lit,group,sign,batch} from '../../art.js'
import {place,glossy} from '../../furniture-model.js'
import {way} from '../../room-door.js'
import {LAMP,SIGN} from '../../lit-rules.js'
import {frame} from '../../venues.js'
import {hall,lifts} from './room-rules.js'

const R=Math.PI/2,{X,Z,H}=hall
export const steel=0x8a9098,dark=0x2b2f38,orange=0xe2852a,cream=0xf0e6d2,brick=0xb87058,concrete=0xa3a39c,wood=0x8a5a34,blue=0x2f5f7a,tyre=0x17191d
export const tyreAt=(g,x,y,z,flat=true,size=.66)=>{const o=cyl(g,tyre,x,y,z,size,.22,size),r=cyl(g,steel,x,y,z,size*.55,.23,size*.55);if(!flat)o.rotation.z=r.rotation.z=R;return o}

// ---- The street side. at: the spot before the door, 1.1 m off the wall (repair-rules.js remont).
export const fascia={y:4.35,z:-.62,w:8.6,h:.8},gateAt=4.6 // where the owner's sign goes; how far along the wall the big gate is
export function* front(t,at,solid){
  const y=t.height(at.x,at.z),g=group(t.g,at.x,y,at.z,at.a),wall=-1.02,cos=Math.cos(at.a),sin=Math.sin(at.a)
  g.name='Töökoda';const spot=(u,v)=>[at.x+u*cos+v*sin,at.z-u*sin+v*cos],low=(u,v)=>t.height(...spot(u,v))-y
  const block=(u,v,w,d,h)=>t.solids.push(solid(...spot(u,v),w,d,y+h,at.a))
  // A painted band on the old wall, orange below, with the board for the sign.
  const mid=(gateAt+3.1-2.4)/2+.1,wide=gateAt+3.1+2.4+.4;box(g,cream,mid,1.9,wall+.08,wide,5.6,.1);box(g,orange,mid,.35,wall+.12,wide,1.5,.08);box(g,dark,mid,4.35,wall+.22,9.4,1.05,.26);box(g,steel,mid,4.98,wall+.36,9.8,.08,.62)
  // The gate: panels between rails, a row of panes lit from behind, a yellow and black edge.
  const G=gateAt;box(g,dark,G,1.75,wall+.16,4.9,3.6,.14);for(let i=0;i<5;i++)box(g,i%2?0x5f6b74:0x6a7680,G,.38+i*.68,wall+.26,4.5,.62,.07)
  for(let i=0;i<5;i++)lit(g,0xffdf9a,SIGN,G-1.72+i*.86,2.42,wall+.31,.66,.44,.03);box(g,dark,G,.98,wall+.32,.5,.06,.05);for(let i=0;i<10;i++)box(g,i%2?0xf2c14e:dark,G-2.03+i*.45,.06,wall+.33,.45,.14,.04)
  for(const d of [-1,1])for(let i=0;i<6;i++)box(g,i%2?0xf2c14e:dark,G+d*2.4,.25+i*.5,wall+.3,.16,.5,.16)
  yield
  // Old concrete before it all, laid in slabs as the ground goes.
  for(let i=0;i<8;i++)for(let j=0;j<3;j++){const u=-2.2+i*1.42,v=-.25+j*1.42,h=Math.max(...[[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]].map(([a,b])=>low(u+a,v+b)));box(g,(i*3+j)%4?0x8d8d88:0x7f807d,u,h-.12,v,1.4,.3,1.4)}
  // The small door, a window beside it, lamps, and what has gathered by the wall.
  box(g,dark,0,1.15,wall+.18,1.5,2.7,.12);box(g,blue,0,1.1,wall+.26,1.15,2.3,.08);lit(g,0xffdf9a,SIGN,0,1.62,wall+.31,.7,.62,.03);box(g,steel,.45,1,wall+.34,.05,.22,.08);box(g,0x77746c,0,low(0,.1)+.03,wall+.7,1.6,.12,.9)
  sign(g,'SEES ON TÄNA KUUM TEE',0,2.42,wall+.3,1.3,.18,'#f0e6d2','#2b2f38')
  for(const u of [-1.2,1.4,gateAt+2.95]){box(g,dark,u,3.3,wall+.4,.06,.06,.5);lit(g,0xffcf86,LAMP,u,3.18,wall+.66,.3,.12,.26)}
  {const u=-1.9,v=-.35,h=low(u,v);for(let i=0;i<4;i++)tyreAt(g,u,h+.12+i*.23,v,true,.7);block(u,v,.75,.75,1);tyreAt(g,u+.05,h+.38,v+.62,true,.68).rotation.x=0}
  {const u=gateAt+3.35,v=-.3,h=low(u,v);cyl(g,blue,u,h+.45,v,.6,.9,.6);cyl(g,dark,u,h+.91,v,.62,.04,.62);block(u,v,.65,.65,1)}
  yield
  block(mid,wall+.1,wide,.3,4.6);for(const u of [0,gateAt])t.keep.push([...spot(u,2),3.6]);t.keep.push([...spot(gateAt,5),3.6]);batch(g)
}

// ---- The room.
export function build(w){
  const g=group(w.root),flat=(c,x,y,z,a,h,b)=>box(g,c,x,y,z,a,h,b)
  w.lid={y:H-.1,back:-Z};w.shell={f:frame(0,0,0),place:{kind:'kodu'},h:H+.2,size:{half:X+.4,back:Z+.4}}
  // Worn concrete with a painted line round each bay.
  glossy(flat(concrete,0,-.1,0,X*2+.6,.2,Z*2+.6),'top');for(let i=0;i<9;i++)flat(0x96968f,-X+1.2+i*2.3,.002,0,.03,.003,Z*2);for(const z of [-4,.6,4.4])flat(0x96968f,0,.002,z,X*2,.003,.03)
  for(const [i,q] of lifts.entries()){for(const d of [-1,1])flat(0xf2c14e,q.x+d*2.05,.006,q.z+.2,.09,.006,6.2);const n=group(g,q.x,.01,.55);box(n,0xf2c14e,0,0,0,1.2,.006,.09);void i}
  for(const [x,z,r] of [[-5.9,-1.4,.9],[1.4,-2.2,.7],[3.6,1.2,.5]])cyl(g,0x5f6166,x,.005,z,r,.006,r*.8) // old oil
  // Walls: brick with a painted foot; steel posts and trusses under a corrugated roof.
  const foot=(x,z,a,b)=>{flat(0x5a7d88,x,.7,z,a,1.4,b);flat(orange,x,1.43,z,a+.01,.07,b+.01)}
  w.wall(0,-Z-.15,X*2+.6,.3,H,brick);foot(0,-Z+.02,X*2,.05);w.wall(-X-.15,0,.3,Z*2,H,brick);foot(-X+.02,0,.05,Z*2);w.wall(X+.15,0,.3,Z*2,H,brick);foot(X-.02,0,.05,Z*2)
  for(let i=0;i<70;i++){const u=((i*37)%70)/70,y=1.7+((i*23)%31)/9;if(i%3)flat(i%2?0xa5604a:0xc98268,-X+.4+u*(X*2-.8),y,-Z+.01,.42,.14,.02);else flat(0xa5604a,(i%2?1:-1)*(X-.01),y,-Z+.5+u*(Z*2-1),.02,.14,.42)}
  for(const x of [-9.2,-4.6,0,4.6,9.2]){flat(steel,x,H/2,-Z+.14,.2,H,.2);flat(steel,x,H-.35,0,.16,.12,Z*2);flat(steel,x,H-.85,0,.1,.1,Z*2);for(let i=0;i<9;i++){const q=flat(steel,x,H-.6,-Z+1.1+i*1.5,.06,.06,.9);q.rotation.x=i%2?.6:-.6}}
  flat(0x4a5058,0,H+.05,0,X*2+.6,.2,Z*2+.6)
  // High windows along the back, and what one sees through them: a grey sky and a chimney.
  for(const q of lifts){flat(dark,q.x,3.75,-Z+.04,3.4,1.15,.06);lit(g,0xb9cdd6,SIGN,q.x,3.75,-Z+.08,3.2,.98,.02);for(let i=1;i<4;i++)flat(dark,q.x-1.6+i*.8,3.75,-Z+.1,.05,1,.03);flat(dark,q.x,3.75,-Z+.1,3.2,.05,.03)}
  flat(0x7d6a62,3.1,3.7,-Z+.09,.16,.8,.02);flat(0x8c9aa0,-6.2,3.42,-Z+.09,1.5,.32,.02)
  // The side of the lane: the big gate, shut, and the door.
  w.wall(0,Z+.15,X*2+.6,.3,H,null);const {door:d,gate:q}=hall,seg=(a,b,y0,y1)=>flat(brick,(a+b)/2,(y0+y1)/2,Z+.15,b-a,y1-y0,.3)
  seg(-X-.3,-d.half,0,H);seg(-d.half,d.half,d.top,H);seg(d.half,q.x-q.w/2,0,H);seg(q.x-q.w/2,q.x+q.w/2,q.h,H);seg(q.x+q.w/2,X+.3,0,H);foot((-X-d.half)/2,Z-.02,X-d.half,.05);foot((d.half+q.x-q.w/2)/2,Z-.02,q.x-q.w/2-d.half,.05);foot((q.x+q.w/2+X)/2,Z-.02,X-q.x-q.w/2,.05)
  for(let i=0;i<5;i++)flat(i%2?0x5f6b74:0x6a7680,q.x,.38+i*.72,Z+.08,q.w,.69,.1);for(let i=0;i<5;i++)lit(g,0xb9cdd6,SIGN,q.x-2+i,2.54,Z+.01,.74,.44,.03);for(const s of [-1,1])flat(steel,q.x+s*(q.w/2+.06),q.h/2,Z-.03,.1,q.h,.12);flat(steel,q.x,q.h+.12,Z-.15,q.w+.3,.24,.24)
  for(const s of [-1,1])flat(dark,s*(d.half-.05),d.top/2,Z+.08,.12,d.top,.3);flat(dark,0,d.top-.05,Z+.08,d.half*2,.12,.3);flat(blue,0,1.2,Z+.1,1.5,2.4,.07);lit(g,0xb9cdd6,SIGN,0,1.65,Z+.05,.8,.6,.03);flat(steel,.55,1.1,Z,.05,.3,.06);flat(0x3a3f45,0,.012,Z-.7,1.6,.02,.9)
  sign(g,'VÄLJA',0,d.top+.28,Z-.03,1.3,.3,'#2b2f38','#f0e6d2').rotation.y=Math.PI;way(w,0,Z,Math.PI,{half:.85,draw:false})
  // Long lamps over the bays and over the floor.
  for(const l of lifts){flat(dark,l.x,H-1.02,-.7,.3,.08,2.6);lit(g,0xfff0cc,LAMP,l.x,H-1.07,-.7,.2,.03,2.4)}for(const x of [-5.4,0,5.4]){flat(dark,x,H-1.02,3.6,2.6,.08,.3);lit(g,0xfff0cc,LAMP,x,H-1.07,3.6,2.4,.03,.2)}
  // The desk for the customers: a till, papers, a bell, a row of keys on the wall behind.
  const k=hall.desk;w.wall(k.x,k.z,k.w,k.d,k.h,null);flat(0x4d6a73,k.x,k.h/2,k.z,k.w,k.h,k.d);flat(wood,k.x,k.h+.02,k.z,k.w+.14,.07,k.d+.14);for(let i=0;i<6;i++)flat(0x3f5860,k.x-k.w/2+.4+i*.72,.5,k.z-k.d/2-.01,.62,.8,.02);flat(orange,k.x,.93,k.z-k.d/2-.02,k.w,.07,.03)
  place(g,'till',{x:k.x+1.3,y:k.h+.05,z:k.z+.05,a:0});place(g,'mug',{x:k.x-.3,y:k.h+.05,z:k.z+.15});for(let i=0;i<3;i++)flat(0xfffaf0,k.x-1+i*.22,k.h+.06+i*.004,k.z-.08+i*.05,.3,.006,.4).rotation.y=i*.3;cyl(g,0xd9b24a,k.x+.35,k.h+.09,k.z-.18,.13,.07,.13)
  const b=group(g,k.x,2,Z-.06,Math.PI);box(b,wood,0,0,0,2.2,.9,.05);for(let i=0;i<14;i++){const x=-.9+(i%7)*.3,y=.2-Math.floor(i/7)*.42;cyl(b,steel,x,y,.05,.03,.06,.03).rotation.x=R;if(i%3)box(b,[0xf2c14e,0xd9583f,0x3f8fc9][i%3],x,y-.13,.05,.08,.13,.02)}
  // The workbench under a wall of tools; on the board the shape of a spanner that nobody has given back.
  const q2=hall.bench,t=group(g,q2.x,0,q2.z,R);w.wall(q2.x,q2.z,q2.d,q2.w,.95,null);box(t,wood,0,.92,0,q2.w,.08,q2.d);box(t,dark,0,.45,-.05,q2.w-.2,.86,q2.d-.15);for(let i=0;i<4;i++){box(t,orange,-1.5+i,.6,.31,.9,.32,.03);box(t,steel,-1.5+i,.66,.34,.3,.03,.03)}
  box(t,0x5a6270,0,2,-.36,q2.w,1.5,.05);for(let i=0;i<13;i++){const x=-1.85+i*.31,h=.34+((i*7)%5)*.09;box(t,[steel,0xc9d0d6,steel,0xd9583f][i%4],x,2.35-(i%2)*.6,-.31,.055,h,.03);box(t,steel,x,2.35-(i%2)*.6+h/2,-.31,.12,.08,.03)}
  box(t,cream,1.55,2.3,-.33,.3,.55,.01);box(t,0x5a6270,1.55,2.3,-.32,.07,.42,.01);box(t,dark,1.2,1.06,.05,.42,.2,.3);cyl(t,steel,-1.5,1.05,.1,.16,.2,.16)
  // Tyres by the wall, a barrel, a drain of old posters.
  for(let r=0;r<2;r++)for(let i=0;i<4;i++)tyreAt(g,X-.5,.42+r*.85,-.6-i*.36-.4,false,.7).rotation.set(R,0,0);w.wall(X-.5,-1.55,.8,1.7,1.6,null)
  cyl(g,blue,-9.4,.45,-6.3,.62,.9,.62);w.wall(-9.4,-6.3,.7,.7,.95,null)
  for(const [x,z,a,c1,c2] of [[-X+.05,4,R,0x2f6f7f,0xf2c14e],[X-.05,-4.6,-R,0x8a3a2a,0xf0dfc0]]){const p=group(g,x,2.4,z,a);box(p,c1,0,0,0,.9,1.2,.02);orb(p,c2,0,.18,.01,.5,.5,.02);box(p,c1,0,.18,.03,.24,.24,.02);box(p,c2,0,-.32,.015,.62,.08,.01);box(p,c2,0,-.46,.015,.42,.05,.01)}
  batch(g)
}
// The posts of a lift, which stand still; what goes up and down with the car is life.js.
export function posts(g,q){
  for(const d of [-1,1]){box(g,orange,q.x+d*1.62,1.95,q.z,.22,3.9,.3);box(g,dark,q.x+d*1.5,1.95,q.z,.05,3.7,.16);box(g,steel,q.x+d*1.62,.04,q.z,.6,.08,.8)}
  box(g,orange,q.x,3.95,q.z,3.5,.16,.24);box(g,dark,q.x-1.62,1.35,q.z+.18,.18,.3,.08);cyl(g,0xd9583f,q.x-1.62,1.42,q.z+.24,.06,.03,.06).rotation.x=R;cyl(g,0x3f9a55,q.x-1.62,1.3,q.z+.24,.06,.03,.06).rotation.x=R
}
export function arms(g,q){
  const m=group(g,q.x,0,q.z);for(const d of [-1,1]){box(m,dark,d*1.5,.2,0,.2,.34,.3);for(const e of [-1,1]){const a=box(m,steel,d*1.05,.12,e*.5,1,.09,.13);a.rotation.y=d*e*.62;cyl(m,dark,d*.68,.17,e*.78,.16,.08,.16)}}
  batch(m);return m
}
