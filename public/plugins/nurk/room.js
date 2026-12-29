// B2213: the bar itself: the low front on the ground floor of a block of flats in Uus Maailm, people's balconies right over it, and the room: a long
// counter with a lit wall of bottles, a small stage under a sign, a floor to dance on, tables with lamps, two side rooms behind curtains.
// What changes with the owner's bar (curtains, taps, stage, people, light) is life.js; the owner's own name over the front is bar-street.js.
import {T,box,cyl,orb,lit,group,sign,batch} from '../../art.js'
import {place,glossy} from '../../furniture-model.js'
import {counter} from '../../furniture-set.js'
import {way} from '../../room-door.js'
import {LAMP,ROOM,SIGN} from '../../lit-rules.js'
import {frame} from '../../venues.js'
import {hall,tables,stools} from './room-rules.js'

const R=Math.PI/2,{X,Z,H}=hall
export const green=0x1f4a3c,deep=0x14332a,wood=0x6b3f26,dark=0x23180f,brass=0xc99a4b,plum=0x6a2742,cream=0xf0dfc0,night=0x1c2430
const GREEN='#14332a',CREAM='#f6e7c6'

// ---- The street side. t: the tile, at: the spot before the door, 1.1 m off the wall (bar-rules.js baar). It stays under the balconies.
export const fascia={y:3.16,z:-.32,w:6.6,h:.62} // where the owner's sign goes
export function* front(t,at,solid){
  const y=t.height(at.x,at.z),g=group(t.g,at.x,y,at.z,at.a),wall=-.76,cos=Math.cos(at.a),sin=Math.sin(at.a)
  g.name='Baar';const spot=(u,v)=>[at.x+u*cos+v*sin,at.z-u*sin+v*cos],low=(u,v)=>t.height(...spot(u,v))-y
  const block=(u,v,w,d,h)=>t.solids.push(solid(...spot(u,v),w,d,y+h,at.a))
  box(g,dark,0,1.5,wall+.1,9.4,4.2,.12);box(g,green,0,3.16,wall+.26,9.5,.8,.36);box(g,brass,0,2.73,wall+.34,9.5,.05,.36);box(g,deep,0,3.6,wall+.3,9.7,.1,.5)
  for(const u of [-4.6,-1.05,1.05,4.6]){box(g,green,u,1.2,wall+.25,.3,3.1,.34);box(g,brass,u,2.55,wall+.41,.32,.05,.06)}
  // Windows of small panes: below bottle glass, above it the lamps, bottles and shoulders of the room (SIGN: each glows in its own colour).
  for(const d of [-1,1]){
    const c=d*2.83;box(g,green,c,.05,wall+.24,3.3,1.5,.3);for(let i=0;i<3;i++)box(g,deep,d*(1.8+i*1.03),.42,wall+.41,.84,.44,.03)
    lit(g,0xc07a30,SIGN,c,1.72,wall+.2,3.2,1.8,.05);lit(g,0x4a2f18,SIGN,c,1.1,wall+.24,3.2,.5,.05)
    for(let i=0;i<9;i++)lit(g,[0x3f8f4e,0xc98a2c,0x7fb0c4,0x9a3a3a][i%4],SIGN,c-1.35+i*.33,2.26,wall+.24,.1,.3-(i%3)*.05,.04);lit(g,0x2a180c,SIGN,c,2.08,wall+.24,2.9,.05,.05)
    for(let i=0;i<3;i++){const u=c-1+i*.95;lit(g,[0x2f4a5a,0x7a3a2a,0x4a4a2a][i],SIGN,u,1.46,wall+.26,.36,.34,.04);lit(g,0xa87552,SIGN,u,1.72,wall+.26,.19,.23,.04);lit(g,[0x2a1a12,0x8a5a2a,0x1a1412][i],SIGN,u,1.82,wall+.27,.22,.09,.05)}
    lit(g,0xffcf86,LAMP,c+.5*d,2.5,wall+.25,.36,.16,.06);lit(g,0xffcf86,LAMP,c-.8*d,2.5,wall+.25,.36,.16,.06)
    for(let i=1;i<5;i++)box(g,deep,c-1.65+i*.66,1.72,wall+.3,.045,1.8,.05);box(g,deep,c,1.36,wall+.3,3.3,.045,.05);box(g,deep,c,2,wall+.3,3.3,.045,.05);box(g,brass,c,.83,wall+.38,3.3,.05,.16)
  }
  yield
  // A heavy door with a round window, a lamp on each side, a step, a slate and a barrel with a fern.
  box(g,plum,0,1.15,wall+.24,1.7,2.7,.2);for(let i=0;i<5;i++)box(g,0x54203a,-.6+i*.3,1.15,wall+.35,.02,2.3,.02);const eye=cyl(g,brass,0,1.68,wall+.37,.62,.05,.62);eye.rotation.x=R;const o=lit(g,0xe0a050,ROOM,0,1.68,wall+.4,.36,.36,.03);o.rotation.z=Math.PI/4;box(g,brass,.62,1.15,wall+.44,.05,.5,.07)
  sign(g,'LAHTI 17–24',0,2.36,wall+.37,1.05,.2,CREAM,GREEN);box(g,0x77746c,0,low(0,.2)+.03,wall+.86,1.8,.14,.9)
  for(const u of [-1.05,1.05]){box(g,brass,u,2.3,wall+.58,.05,.05,.4);lit(g,0xffcf86,LAMP,u,2.12,wall+.76,.17,.24,.17);cyl(g,brass,u,2.28,wall+.76,.24,.07,.24)}
  {const h=low(-1.75,-.2);cyl(g,wood,-1.75,.36+h,-.05,.58,.74,.58);for(const k of [.14,.58])cyl(g,dark,-1.75,k+h,-.05,.61,.05,.61);for(let i=0;i<7;i++){const f=box(g,i%2?0x4f8f46:0x3b7238,-1.75+Math.cos(i*.9)*.2,.92+h,-.05+Math.sin(i*.9)*.2,.07,.5,.03);f.rotation.set(Math.sin(i*.9)*.7,0,-Math.cos(i*.9)*.7)}block(-1.75,-.05,.6,.6,1)}
  yield
  block(0,wall+.18,9.4,.46,3.4);for(const u of [-3.5,0,3.5])t.keep.push([...spot(u,1.4),3.4]);batch(g)
}

// ---- The room.
function street(root){
  const g=group(root);box(g,0x3c3d42,0,-.35,14,60,.3,16);box(g,0x24262b,0,-.18,14,60,.02,5.8);box(g,0x55565c,0,-.17,8.6,60,.04,4.4)
  for(let i=0;i<7;i++){const x=-24+i*8;box(g,[0x5a5348,0x4a5560,0x64504a][i%3],x,4.4,22,7.8,9.6,8);for(let j=0;j<3;j++)for(let u=0;u<3;u++)box(g,(i*5+j*3+u)%3?0x2a3340:0xd9a860,x-2.4+u*2.4,1.9+j*2.9,17.96,1.2,1.5,.06)}
  for(const x of [-9,4,14]){cyl(g,0x3a2f26,x,1.3,10.2,.26,3,.26);orb(g,0x2c4632,x,3.8,10.2,2.9,2.8,2.6)}
  batch(g)
}
export function chair(g,s,seat=plum){place(g,'chair',{x:s.x,z:s.z,a:s.a+Math.PI,scale:[1.1,1,1.1],colours:{wood,seat,rail:wood}})}
export function table(g,t){place(g,'cafe',{x:t.x,z:t.z,colours:{top:0x8a5530,edge:wood,iron:dark}});cyl(g,brass,t.x,.78,t.z,.1,.05,.1);cyl(g,0xffd98f,t.x,.85,t.z,.07,.1,.07)}
export function build(w){
  const g=group(w.root),flat=(c,x,y,z,a,h,b)=>box(g,c,x,y,z,a,h,b),{alcove}=hall,far=X+alcove.w+.3
  w.lid={y:H-.05,back:-Z};w.shell={f:frame(1.3,Z-7.3,0),place:{kind:'kodu'},h:H+.2,size:{half:X+1.8,back:7.3-Z*2-.4}}
  street(w.root)
  // Dark boards, a little shiny, and light ones to dance on.
  glossy(flat(0x4a2e1e,1.3,-.1,0,far+X+.3,.2,Z*2+.3),'top');for(let i=0;i<16;i++)flat(i%2?0x553622:0x422818,0,.002,-Z+.4+i*.76,X*2,.003,.03)
  const f=hall.floor;flat(0x8a5a34,f.x,.004,f.z,f.w,.008,f.d);for(let i=0;i<8;i++)for(let j=0;j<4;j++)if((i+j)%2)flat(0x6f4527,f.x-f.w/2+.4+i*.8,.009,f.z-f.d/2+.4+j*.8,.8,.004,.8)
  // Walls: green boards below, dark paper above.
  const paper=0x2c3b36,panel=(x,z,a,b)=>{flat(green,x,.6,z,a,1.2,b);flat(brass,x,1.22,z,a+.02,.05,b+.03)}
  w.wall(0,-Z-.15,X*2+.6,.3,H,paper);panel(0,-Z+.03,X*2,.06)
  w.wall(-X-.15,0,.3,Z*2,H,paper);panel(-X+.03,3.9,.06,Z*2-7.8)
  // The wall on the right has two openings, each into a side room.
  const holes=alcove.z,half=alcove.d/2-.15;let from=-Z
  for(const z of [...holes].sort((p,q)=>p-q)){const to=z-half;w.wall(X+.15,(from+to)/2,.3,to-from,H,paper);panel(X-.03,(from+to)/2,.06,to-from);flat(paper,X+.15,(2.5+H)/2,z,.3,H-2.5,half*2);flat(brass,X-.02,2.5,z,.07,.07,half*2);from=z+half}
  w.wall(X+.15,(from+Z)/2,.3,Z-from,H,paper);panel(X-.03,(from+Z)/2,.06,Z-from)
  for(const z of holes){const c=X+.3+alcove.w/2;w.wall(far+.15,z,.3,alcove.d+.6,H,0x4a2434);for(const s of [-1,1])w.wall(c,z+s*(alcove.d/2+.15),alcove.w,.3,H,0x4a2434);place(g,'pendant',{x:hall.alcove.x,y:H-1.5,z,scale:[.7,.7,.7],colours:{dark,shade:brass,bulb:0xffd98f}});const q=group(g,far-.02,1.9,z,-R);box(q,brass,0,0,0,1.1,.8,.05);box(q,0x2a4a52,0,0,.03,.98,.68,.02);orb(q,0xf3d9a0,.2,.12,.04,.2,.2,.02);box(q,0x17303a,0,-.2,.045,.98,.26,.02)}
  // The street side: two windows and the door.
  w.wall(0,Z+.15,X*2+.6,.3,H,null);const {from:a0,to:a1,sill,top}=hall.window,door=hall.door,panes=[]
  for(const d of [-1,1]){
    const part=(a,b,y0,y1)=>flat(paper,d*(a+b)/2,(y0+y1)/2,Z+.15,b-a,y1-y0,.3);part(door.half,a0,0,H);part(a1,X+.3,0,H);part(a0,a1,0,sill);part(a0,a1,top,H)
    flat(green,d*(door.half+X)/2,.45,Z-.02,X-door.half,.9,.06);flat(wood,d*(a0+a1)/2,sill+.02,Z-.1,a1-a0+.2,.06,.45);for(let i=0;i<6;i++)flat(green,d*(a0+(a1-a0)*i/5),(sill+top)/2,Z+.1,.06,top-sill,.1);flat(green,d*(a0+a1)/2,(sill+top)/2+.2,Z+.1,a1-a0,.05,.1);flat(green,d*(a0+a1)/2,top+.05,Z+.06,a1-a0+.2,.12,.16)
    panes.push([d*(a0+a1)/2,(sill+top)/2,Z+.12,a1-a0,top-sill,.02])
    for(let i=0;i<4;i++)place(g,'bottle',{x:d*(a0+.6+i*1.3),y:sill+.05,z:Z-.12,scale:1.2,colours:{glass:[0x2f8f4e,0xd9a43c,0x8ec9e8,0xb8383f][i]}})
  }
  flat(paper,0,(door.top+H)/2,Z+.15,door.half*2,H-door.top,.3);for(const d of [-1,1])flat(wood,d*(door.half-.05),door.top/2,Z+.08,.12,door.top,.3);flat(wood,0,door.top-.05,Z+.08,door.half*2,.12,.3);flat(plum,0,1.2,Z+.1,1.5,2.4,.07);{const o=cyl(g,brass,0,1.65,Z+.05,.6,.05,.6);o.rotation.x=R;const e=cyl(g,0x2a3340,0,1.65,Z+.03,.48,.05,.48);e.rotation.x=R}flat(brass,.55,1.1,Z,.05,.4,.06);flat(0x5a2434,0,.012,Z-.7,1.6,.02,1)
  sign(g,'TÄNAVALE',0,door.top+.3,Z-.03,1.7,.3,GREEN,CREAM).rotation.y=Math.PI;way(w,0,Z,Math.PI,{half:.85,draw:false})
  // The ceiling: dark, with beams, and a string of small lamps over the floor.
  flat(0x1c1a18,1.3,H+.05,0,far+X+.6,.2,Z*2+.6);for(let x=-6;x<=6;x+=3)flat(wood,x,H-.12,0,.18,.18,Z*2);for(let i=0;i<14;i++){const u=i/13;for(const s of [-1,1])lit(g,[0xffd98f,0xff9d5e,0x9fd6b0][i%3],LAMP,-.6+u*6.6,H-.32-Math.sin(u*Math.PI)*.14,f.z+s*1.5,.07,.09,.07)}
  for(const [x,z] of tables.always)place(g,'pendant',{x,y:H-1.05,z,scale:[.62,.62,.62],colours:{dark,shade:green,bulb:0xffd98f}})
  // The counter and the wall of bottles behind it, lit from behind.
  const c=hall.counter,s=hall.shelf;counter(g,c.x,c.z,c.w,c.d,c.h,{a:R,body:0x5a2d22,top:0xb07a48,trim:brass,till:2.4});w.wall(c.x,c.z,c.d,c.w,c.h,null);w.wall(-X+.28,s.z,.56,s.w,2.4,null)
  glossy(cyl(g,brass,-5.38,.3,c.z,.05,c.w-.2,.05),'chrome').rotation.x=R;for(const q of stools)place(g,'barstool',{x:q.x,z:q.z,colours:{seat:plum,trim:brass,metal:0x8a8f99}})
  flat(dark,-X+.28,.5,s.z,.56,1,s.w);flat(0xb07a48,-X+.28,1.02,s.z,.6,.05,s.w+.05);flat(dark,-X+.03,1.95,s.z,.06,1.85,s.w);for(let i=0;i<3;i++){const y=1.35+i*.5;lit(g,0xe0a050,ROOM,-X+.07,y+.24,s.z,.03,.4,s.w-.2);flat(wood,-X+.2,y,s.z,.34,.04,s.w)}
  for(let i=0;i<48;i++)place(g,'bottle',{x:-X+.2,y:[1.37,1.87,2.37][i%3],z:s.z-s.w/2+.22+((i*7)%48)*.131,a:R,scale:[1.15,.9+i%5*.07,1.15],colours:{glass:[0x2f8f4e,0xd9a43c,0x8ec9e8,0xb8383f,0x6a4a9a][i%5]}})
  for(const z of [-3.2,.3])place(g,'beers',{x:-6.05,y:c.h,z,a:z})
  // The stage: boards, a curtain, the frame for the sign over it (life.js writes it), speakers, a microphone, the sound desk beside it.
  const q=hall.stage;for(let i=0;i<20;i++)flat(i%2?plum:0x561d34,q.x-3.3+i*.35,1.75,-Z+.1,.35,3.4,.12+(i%2)*.06);flat(brass,q.x,3.42,-Z+.16,7.1,.07,.1)
  for(const d of [-1,1]){const x=q.x+d*3.55;w.wall(x,-5.3,.7,.7,2,null);for(const y of [.55,1.5]){flat(0x15161a,x,y,-5.3,.66,.92,.66);for(const [r,o] of [[.5,0x3a3d44],[.36,0x15161a],[.14,0x6a6f78]]){const e=cyl(g,o,x,y,-4.96+(.5-r)*.04,r,.03,r);e.rotation.x=R}}}
  const k=hall.desk;w.wall(k.x,k.z,1.1,.7,1,null);flat(dark,k.x,.5,k.z,1.1,1,.66);const b=box(g,0x2b2e35,k.x,1.05,k.z+.02,1.06,.08,.62);b.rotation.x=.18;for(let i=0;i<7;i++){box(g,0x8a8f99,k.x-.42+i*.14,1.1,k.z+.1,.02,.02,.3).rotation.x=.18;box(g,[0xffca28,0xef5350,0x66bb6a][i%3],k.x-.42+i*.14,1.12,k.z+.02+(i*3%5)*.05,.05,.04,.05)}
  // On the walls: evenings that were.
  for(const [x,z,a,c1,c2] of [[-X+.02,3.4,R,0x2f6f7f,0xf2c14e],[-X+.02,4.9,R,0x8a3a2a,0xf0dfc0],[X-.02,4.9,-R,0x3a5a34,0xf2c14e],[X-.02,.7,-R,0x6a4a9a,0xf0dfc0]]){const p=group(g,x,2.1,z,a);box(p,brass,0,0,0,.86,1.15,.04);box(p,c1,0,0,.03,.78,1.07,.02);orb(p,c2,0,.2,.04,.4,.4,.02);box(p,c2,0,-.2,.045,.6,.06,.02);box(p,c2,0,-.33,.045,.44,.05,.02)}
  place(g,'bigplant',{x:-7.2,z:5.2,scale:[1,1.1,1],colours:{pot:brass}})
  batch(g)
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0x9fc0c4,transparent:true,opacity:.12,depthWrite:false,fog:false}),panes.length),e=new T.Matrix4();panes.forEach(([x,y,z,a,h,b],i)=>m.setMatrixAt(i,e.makeScale(a,h,b).setPosition(x,y,z)));m.userData.own=true;m.name='Klaas';w.root.add(m)
}
