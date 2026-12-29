// B2088: the café itself: the shop front on the ground floor in Vana-Kalamaja, and the room: a tiled counter with shelves behind it, a slate
// with the menu, oak tables, plants and lamps, the street behind two great windows. What changes with the owner's café (goods on the shelves,
// the slate, more tables, machines, people) is life.js; the owner's own name over the front is cafe-street.js.
import {T,box,cyl,orb,lit,group,sign,batch} from '../../art.js'
import {place,glossy} from '../../furniture-model.js'
import {counter} from '../../furniture-set.js'
import {way} from '../../room-door.js'
import {LAMP,ROOM} from '../../lit-rules.js'
import {frame} from '../../venues.js'
import {hall,regularSeat,stationAt} from './room-rules.js'

const R=Math.PI/2,{X,Z,H}=hall
export const teal=0x1f5a5e,deep=0x17444a,cream=0xf3e7d0,oak=0xb07a48,dark=0x3a2a20,terra=0xc9633f,brass=0xc99a4b
const TEAL='#1f5a5e',CREAM='#f8efdc'

// ---- The street side. t: the tile, at: the spot before the door, 1.1 m off the wall (cafe-rules.js cafe).
export const fascia={y:3.72,z:-.62,w:7.4,h:.78} // where the owner's sign goes
export function* front(t,at,solid){
  const y=t.height(at.x,at.z),g=group(t.g,at.x,y,at.z,at.a),wall=-1.1,cos=Math.cos(at.a),sin=Math.sin(at.a)
  g.name='Kohvik';const spot=(u,v)=>[at.x+u*cos+v*sin,at.z-u*sin+v*cos],low=(u,v)=>t.height(...spot(u,v))-y
  const block=(u,v,w,d,h)=>t.solids.push(solid(...spot(u,v),w,d,y+h,at.a))
  // Painted boards from the ground to the sign, over the house's own windows.
  box(g,dark,0,1.6,wall+.1,10.8,4.6,.12);box(g,teal,0,3.72,wall+.28,10.9,1.02,.42);box(g,brass,0,3.17,wall+.36,10.9,.07,.42);box(g,deep,0,4.27,wall+.34,11.2,.14,.62)
  for(const u of [-5.3,-1.05,1.05,5.3]){box(g,teal,u,1.45,wall+.26,.34,3.5,.36);box(g,brass,u,3.02,wall+.42,.36,.05,.08)}
  for(const d of [-1,1]){
    box(g,teal,d*3.17,-.1,wall+.26,4,1.3,.34);for(let i=0;i<3;i++)box(g,deep,d*(1.95+i*1.22),.22,wall+.44,1.02,.46,.03)
    // Behind the glass: a warm room with a shelf of cakes on the sill, lamps and somebody's plants.
    lit(g,0x8f6238,ROOM,d*3.17,1.85,wall+.2,3.9,2.3,.05);lit(g,0x5c3d26,ROOM,d*3.17,1.02,wall+.24,3.9,.6,.05)
    lit(g,0x1c2b2a,ROOM,d*3.3,2.3,wall+.24,2.2,.46,.04);for(let i=0;i<5;i++)lit(g,i%2?0xc99a4b:0xb9b09c,ROOM,d*(2.45+i*.42),2.36-(i%2)*.14,wall+.27,.3,.05,.02)
    lit(g,0x1f4a4d,ROOM,d*3.4,1.2,wall+.26,2.9,.4,.04);for(let i=0;i<3;i++){const u=d*(2.2+i*.95);lit(g,[0xa8492f,0x35566b,0x8a6a2a][i],ROOM,u,1.42,wall+.28,.34,.44,.04);lit(g,0xa87552,ROOM,u,1.76,wall+.28,.2,.24,.04);lit(g,[0x2a1a12,0x7a4a24,0xb08a3a][i],ROOM,u,1.87,wall+.29,.24,.1,.05)}
    for(let i=0;i<3;i++){lit(g,0xffe6b4,LAMP,d*(2.1+i*1.05),2.62,wall+.27,.3,.2,.06);box(g,dark,d*(2.1+i*1.05),2.85,wall+.27,.02,.3,.02)}
    box(g,oak,d*3.17,.72,wall+.36,3.9,.07,.3);for(let i=0;i<4;i++){const u=d*(1.75+i*.92);cyl(g,0xf4efe2,u,.86,wall+.38,.3,.03,.24);cyl(g,[0xc9304a,0xe2b36a,0x7a4a2b,0xf2c14e][i],u,.93,wall+.38,.24,.1,.2)}
    for(const u of [1.85,3.17,4.5])box(g,teal,d*u,1.85,wall+.4,.07,2.3,.06)
  }
  yield
  // The door between the windows, a lamp and a step.
  box(g,deep,0,1.3,wall+.24,1.8,2.7,.2);lit(g,0x9c6c3e,ROOM,0,1.62,wall+.36,1.1,1.6,.03);box(g,teal,0,.4,wall+.37,1.2,.7,.04);for(const u of [-.66,.66])box(g,teal,u,1.35,wall+.37,.18,2.6,.06);box(g,teal,0,2.55,wall+.37,1.4,.2,.06);box(g,brass,.48,1.12,wall+.46,.05,.36,.06)
  sign(g,'LAHTI 7–20',0,2.03,wall+.41,.95,.2,CREAM,TEAL);box(g,0x8a8780,0,low(0,.2)+.03,wall+.9,1.9,.14,1)
  // A striped awning over each window.
  for(const d of [-1,1]){const n=10,w=4.1/n;for(let i=0;i<n;i++){const u=d*1.13+d*(i+.5)*w,c=i%2?cream:terra;const q=box(g,c,u,2.98,wall+1.02,w+.004,.05,1.36);q.rotation.x=.34;box(g,c,u,2.66,wall+1.67,w+.004,.2,.04)}}
  yield
  for(const u of [-5.3,5.3]){box(g,brass,u,2.62,wall+.62,.06,.06,.5);lit(g,0xffdf9e,LAMP,u,2.42,wall+.86,.2,.26,.2);cyl(g,brass,u,2.6,wall+.86,.28,.08,.28)}
  // Two tubs by the door, and a bench under the left window.
  for(const u of [-1.35,1.35]){const h=low(u,-.2);cyl(g,deep,u,.26+h,-.25,.46,.56,.46);for(let i=0;i<5;i++)orb(g,i%2?0x5d9c46:0x47803a,u+(i-2)*.09,.66+h+(i%3)*.12,-.25+(i%2)*.12-.06,.34,.36,.34);for(let i=0;i<4;i++)orb(g,terra,u+(i-1.5)*.13,.84+h+(i%2)*.1,-.13,.08,.08,.08);block(u,-.25,.5,.5,.9)}
  block(0,wall+.2,10.9,.5,3.6)
  for(const u of [-4,0,4])t.keep.push([...spot(u,1.4),3.6])
  yield;batch(g)
}

// ---- The room.
function street(root){
  const g=group(root);box(g,0x8f8c86,0,-.35,14,60,.3,18);box(g,0x4d4c4a,0,-.18,14,60,.02,6.4);box(g,0xb9b3a6,0,-.17,8.2,60,.04,4)
  for(let i=0;i<9;i++){const x=-28+i*7;box(g,[0xe8cf9a,0xb8c9b0,0xd99a78,0xd9d3c4,0x9fb7c4][i%5],x,3.4,24.5,6.8,7.6+i%3,8);box(g,0x7a4636,x,7.6+i%3*.5,24.5,7,.9,8.2)
    for(let j=0;j<2;j++)for(let u=0;u<3;u++){box(g,0xf4efe2,x-2+u*2,1.8+j*2.7,20.48,1.1,1.5,.06);box(g,0x55788a,x-2+u*2,1.8+j*2.7,20.44,.86,1.26,.06)}}
  for(const x of [-11,-3.6,5,13]){cyl(g,0x5f4a34,x,1.3,9.8,.26,3,.26);orb(g,0x5d8c3c,x,3.7,9.8,2.8,2.9,2.6);orb(g,0x76a34a,x+.7,4.3,9.5,1.9,1.8,1.8)}
  batch(g)
}
export function chair(g,s,seat=terra){place(g,'chair',{x:s.x,z:s.z,a:s.a+Math.PI,scale:[1.1,1,1.1],colours:{wood:oak,seat,rail:oak}})}
export function table(g,t){place(g,'cafe',{x:t.x,z:t.z,colours:{top:0xe9d9bb,edge:oak,iron:dark}});cyl(g,teal,t.x,.82,t.z,.07,.14,.07);orb(g,0xf2c14e,t.x,.94,t.z,.1,.1,.1);orb(g,0x5d9c46,t.x+.04,.9,t.z+.03,.07,.07,.07)}
export function build(w){
  const g=group(w.root),flat=(c,x,y,z,a,h,b)=>box(g,c,x,y,z,a,h,b)
  w.lid={y:H-.05,back:-Z};w.shell={f:frame(0,Z-7.3,0),place:{kind:'kodu'},h:H+.2,size:{half:X+.4,back:7.3-Z*2-.4}}
  street(w.root)
  // The floor: chequered tiles by the counter, oak boards under the tables.
  glossy(flat(cream,0,-.1,-3.125,X*2+.3,.2,4.15),'tile');flat(oak,0,-.1,2.1,X*2+.3,.2,6.3)
  for(let i=0;i<30;i++)for(let j=0;j<4;j++)if((i+j)%2)flat(teal,-X+.25+i*.52,.002,-2+j*.26,.52,.004,.26)
  for(let i=0;i<12;i++)flat(i%2?0xa06d3f:0xbd8854,0,.002,-.72+i*.5,X*2,.003,.03)
  // Walls: tiles to shoulder height behind the counter, boards and warm plaster round the tables.
  w.wall(0,-Z-.15,X*2+.6,.3,H,0xe9d6b4);for(const d of [-1,1]){w.wall(d*(X+.15),0,.3,Z*2,H,0xf0dfc0);flat(teal,d*(X-.02),.55,1.2,.06,1.1,7.9);flat(brass,d*(X-.03),1.12,1.2,.08,.05,7.9);for(let i=0;i<16;i++)flat(deep,d*(X-.06),.54,-2.5+i*.5,.03,1.04,.04)}
  w.wall(0,Z+.15,X*2+.6,.3,H,null)
  const {from,to,sill,top}=hall.window,door=hall.door,panes=[]
  for(const d of [-1,1]){
    const part=(a,b,y0,y1)=>flat(0xf0dfc0,d*(a+b)/2,(y0+y1)/2,Z+.15,b-a,y1-y0,.3)
    part(door.half,from,0,H);part(to,X+.3,0,H);part(from,to,0,sill);part(from,to,top,H)
    flat(oak,d*(from+to)/2,sill+.03,Z-.12,to-from+.2,.07,.5);for(let i=0;i<4;i++)flat(teal,d*(from+(to-from)*i/3),(sill+top)/2,Z+.1,.09,top-sill,.12);flat(teal,d*(from+to)/2,top-.55,Z+.1,to-from,.07,.12);flat(teal,d*(from+to)/2,top+.05,Z+.08,to-from+.2,.12,.16)
    panes.push([d*(from+to)/2,(sill+top)/2,Z+.12,to-from,top-sill,.02])
    place(g,'potted',{x:d*2.1,y:sill+.065,z:Z-.16,scale:1.1,colours:{pot:terra}});place(g,'potted',{x:d*6.6,y:sill+.065,z:Z-.16,colours:{pot:teal}});place(g,'books',{x:d*4.3,y:sill+.065,z:Z-.14,a:.3})
  }
  flat(0xf0dfc0,0,(door.top+H)/2,Z+.15,door.half*2,H-door.top,.3)
  for(const d of [-1,1])flat(teal,d*(door.half-.05),door.top/2,Z+.08,.12,door.top,.3);flat(teal,0,door.top-.05,Z+.08,door.half*2,.12,.3);flat(teal,0,.4,Z+.1,1.5,.8,.07);flat(brass,.52,1.15,Z,.05,.4,.06);panes.push([0,1.65,Z+.1,1.5,1.7,.02]);flat(0x5b5148,0,.012,Z-.6,1.5,.02,.8)
  sign(g,'TÄNAVALE',0,door.top+.28,Z-.03,1.7,.3,TEAL,CREAM).rotation.y=Math.PI
  way(w,0,Z,Math.PI,{half:.85,draw:false})
  // The ceiling with beams, and a lamp over each pair of tables.
  flat(0xfff4dd,0,H+.05,0,X*2+.6,.2,Z*2+.6);for(let x=-6;x<=6;x+=3)flat(oak,x,H-.14,0,.2,.2,Z*2)
  for(const x of [-5.9,-3.1,3.1,5.9])for(const z of [.6,2.95]){place(g,'pendant',{x,y:H-.86,z,scale:[.68,.68,.68],colours:{dark,shade:terra,bulb:0xfff0c0}})}
  for(let i=0;i<5;i++)cyl(g,0xfff0c0,-4.9+i*1.8,H-.3,-3.3,.34,.08,.34)
  // The counter with its glass case and the till, and the wall behind it.
  const c=hall.counter,s=hall.shelf,o=counter(g,c.x,c.z,c.w,c.d,c.h,{body:teal,top:0xe9d9bb,trim:brass,till:hall.till.x-.55-c.x});void o
  w.wall(c.x,c.z,c.w,c.d,c.h,null);w.wall(s.x,-Z+.3,s.w,.62,2.1,null)
  flat(deep,s.x,.45,-Z+.32,s.w,.9,.6);flat(0xe9d9bb,s.x,.92,-Z+.33,s.w+.05,.06,.66);for(let i=0;i<7;i++){const q=stationAt(i);flat(oak,q.x,.45,-Z+.63,.96,.72,.03);flat(brass,q.x,.72,-Z+.66,.3,.04,.03)}
  for(let i=0;i<26;i++)for(let j=0;j<4;j++)flat((i*7+j*3)%5?0xf8efdc:0xb9d3cd,s.x-s.w/2+.17+i*.331,1.03+j*.17,-Z+.02,.315,.155,.04)
  flat(oak,s.x,1.78,-Z+.2,s.w,.05,.36);for(let i=0;i<20;i++){const u=s.x-s.w/2+.3+i*.42;if(i%5===4)place(g,'jar',{x:u,y:1.8,z:-Z+.2,scale:.8});else for(let k=0;k<1+i%3;k++)cyl(g,[0xf4efe2,terra,teal][(i+k)%3],u,1.85+k*.075,-Z+.2,.15,.07,.15)}
  // At the right behind the counter: the way in, a sink, the kitchen door.
  flat(0xd8dde0,4.4,.45,-Z+.32,1.4,.9,.6);cyl(g,0x9aa4ad,4.4,.93,-Z+.34,.5,.05,.4);cyl(g,0x9aa4ad,4.4,1.12,-Z+.14,.04,.4,.04);w.wall(4.4,-Z+.3,1.4,.62,.95,null)
  flat(teal,6.4,1.1,-Z+.03,1.1,2.2,.08);lit(g,0xffdf9e,ROOM,6.4,1.65,-Z+.08,.5,.5,.03);sign(g,'KÖÖK',6.4,2.42,-Z+.06,.9,.26,TEAL,CREAM)
  // The regular's corner: an armchair by a small table under a lamp and pictures of the sea.
  place(g,'cafe',{x:regularSeat.table.x,z:regularSeat.table.z,scale:[.8,.9,.8],colours:{top:0xe9d9bb,edge:oak,iron:dark}});chair(g,regularSeat,teal);w.wall(regularSeat.table.x,regularSeat.table.z,.55,.55,.75,null)
  place(g,'bigplant',{x:6.9,z:4.4,scale:[1,1.1,1],colours:{pot:terra}});place(g,'bigplant',{x:-6.95,z:-1.2,scale:[.9,1.15,.9],colours:{pot:teal}})
  for(const [x,z,a,k] of [[-X+.02,1.8,R,0],[X-.02,1.8,-R,1],[X-.02,-1.1,-R,2]]){const q=group(g,x,2,z,a);box(q,oak,0,0,0,1.5,1,.05);box(q,[0xa9cfd6,0xf2c79a,0x9fc4d0][k],0,.14,.03,1.36,.58,.02);box(q,[0x2f6f7f,0x3f7d8a,0x24586a][k],0,-.28,.03,1.36,.3,.02);orb(q,0xf7e3a0,.35-.3*k,.22,.04,.18,.18,.02);box(q,dark,-.2+.2*k,-.12,.045,.36,.07,.02);const m=box(q,0xfffaf0,-.15+.2*k,.07,.045,.2,.3,.02);m.rotation.z=.12}
  batch(g)
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xcfe8ea,transparent:true,opacity:.13,depthWrite:false,fog:false}),panes.length),q=new T.Matrix4();panes.forEach(([x,y,z,a,h,b],i)=>m.setMatrixAt(i,q.makeScale(a,h,b).setPosition(x,y,z)));m.userData.own=true;m.name='Klaas';w.root.add(m)
}
