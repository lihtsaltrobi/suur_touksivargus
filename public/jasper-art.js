// B1571: Jasper's workshop on Laki (jasper-rules.js): a light sandwich-panel box with a blue band, a flat roof, the wide
// door rolled up, a painted concrete floor with the bay lines and a two-post lift, a workbench, a tool cabinet, tyres,
// strip lights, the frame of the list board on the back wall, and the hardware store's pylon by the pavement. Built
// by the tile that holds it, boxes batched; the words (the board, the signs) and Jasper are in jasper.js, since a
// node test builds this without a canvas.
import {T,group,box,cyl,batch} from './art.js'
import {floors} from './clearings.js'
import {solid} from './city.js'
import {frame,world,shop,bay,board,store,owns,clear,middle,rare} from './jasper-rules.js'

const panel=0xd9dcdc,band=0x2c5d9e,roofTar=0x3a3c3f,floorGrey=0x9a9c98,yellow=0xe7c12c,steel=0x6c747c,red=0xb8322c,wood=0x9a7a52,rubber=0x1c1c1e,dark=0x2b2d30
const light=new T.MeshBasicMaterial({color:0xf4f8ff}),strip=new T.BoxGeometry(.16,.05,5)
export let built=0 // how many times a tile built it (tests)

floors.push(t=>{
  // The rare cars' home spots are kept clear too (jasper.js parks them there in their hours).
  for(const r of Object.values(rare))if(owns(t,r))t.keep.push([r.x,r.z,3.2])
  if(!owns(t))return
  built++
  t.keep.push(clear)
  const base=t.height(middle.x,middle.z),g=group(t.g,frame.x,base,frame.z,frame.a)
  const put=(u,v,w,d,top)=>{const q=world(u,v);t.solids.push(solid(q.x,q.z,w,d,base+top,frame.a))}
  const {u0,u1,v0,v1,h,wall,door:[d0,d1],doorH}=shop,W=u1-u0,D=v1-v0,uc=(u0+u1)/2,vc=(v0+v1)/2
  // Walls: the back, the two sides, the front either side of the door and over it; a blue band round the top.
  box(g,panel,uc,h/2,v1-wall/2,W,h,wall)
  for(const u of [u0+wall/2,u1-wall/2])box(g,panel,u,h/2,vc,wall,h,D)
  box(g,panel,(u0+d0)/2,h/2,v0+wall/2,d0-u0,h,wall)
  box(g,panel,(d1+u1)/2,h/2,v0+wall/2,u1-d1,h,wall)
  box(g,panel,(d0+d1)/2,(doorH+h)/2,v0+wall/2,d1-d0,h-doorH,wall)
  box(g,band,uc,h-.35,v0-.01,W+.02,.5,.04)
  box(g,band,uc,h-.35,v1+.01,W+.02,.5,.04)
  for(const u of [u0-.01,u1+.01])box(g,band,u,h-.35,vc,.04,.5,D+.02)
  box(g,roofTar,uc,h+.08,vc,W+.4,.16,D+.4)
  // The door rolled up in its box over the opening, its rails down both sides.
  box(g,steel,(d0+d1)/2,doorH+.25,v0+.45,d1-d0,.5,.5)
  for(const u of [d0+.06,d1-.06])box(g,dark,u,doorH/2,v0+.3,.08,doorH,.08)
  // The floor, the yellow bay lines and the lift's two posts with their arms folded along them.
  box(g,floorGrey,uc,.02,vc,W-.1,.04,D-.1)
  for(const s of [-1,1])box(g,yellow,bay.u+s*1.6,.045,(bay.v0+bay.v1)/2,.08,.01,bay.v1-bay.v0)
  for(const s of [-1,1]){
    box(g,steel,bay.u+s*1.75,1.6,(bay.v0+bay.v1)/2,.3,3.2,.3)
    box(g,red,bay.u+s*1.75,3.25,(bay.v0+bay.v1)/2,.34,.1,.34)
    box(g,steel,bay.u+s*1.45,.12,(bay.v0+bay.v1)/2,.5,.08,1.4)
  }
  // The workbench and the red tool cabinet on the right wall, tyres in the far left corner, a shelf of oil.
  box(g,wood,u1-.55,.92,v1-4.2,.8,.06,2.6);for(const dv of [-1.2,1.2])for(const du of [-.3,.3])box(g,steel,u1-.55+du,.45,v1-4.2+dv,.06,.9,.06)
  put(u1-.55,v1-4.2,.85,2.7,.95)
  box(g,red,u1-.45,.65,v1-1.9,.6,1.3,1.1);box(g,dark,u1-.76,.9,v1-1.9,.02,.02,.9)
  put(u1-.45,v1-1.9,.65,1.15,1.3)
  for(let i=0;i<5;i++)cyl(g,rubber,u0+.75,.12+i*.22,v1-.8,.66,.21,.66)
  for(let i=0;i<3;i++)cyl(g,rubber,u0+1.55,.12+i*.22,v1-.8,.66,.21,.66)
  put(u0+1.15,v1-.8,1.6,.75,1.2)
  box(g,steel,u0+.25,1.6,vc,.4,.04,3);for(let i=0;i<6;i++)box(g,i%2?0x2f6a3a:0xc49a2a,u0+.25,1.75,vc-1.2+i*.48,.18,.26,.14)
  // The frame of the list board (its face is drawn in jasper.js).
  box(g,dark,board.u,board.y,v1-wall-.02,board.w+.16,board.h+.16,.04)
  // Strip lights under the roof.
  batch(g)
  for(const u of [uc-3,uc+3]){const m=new T.Mesh(strip,light);m.position.set(u,h-.1,vc);g.add(m)}
  // The store's pylon: two posts and the blank panel its name goes on.
  for(const s of [-1,1])box(g,steel,store.u+s*.9,2.2,store.v,.14,4.4,.14)
  box(g,0xf1f1ec,store.u,3.75,store.v,2.4,1.1,.12)
  put(store.u,store.v,2.1,.3,4.4)
  // Solid walls, so a car stops at them, the door open; the roof keeps the rain off.
  put(uc,v1-wall/2,W,wall,h)
  for(const u of [u0+wall/2,u1-wall/2])put(u,vc,wall,D,h)
  put((u0+d0)/2,v0+wall/2,d0-u0,wall,h)
  put((d1+u1)/2,v0+wall/2,u1-d1,wall,h)
  {const q=world(uc,vc);(t.covers??=[]).push(solid(q.x,q.z,W,D,base+h,frame.a))}
})
