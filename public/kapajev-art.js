// B1568: Kapajev's box at the north end of the Hiinalinn garage rows (kapajev-rules.js): grey blockwork walls, a flat
// tarred roof, the up-and-over door rolled up under the lintel, a stained concrete floor, a steel shelf on the back
// wall, a crate and a tyre stack, and one weak yellow bulb. Built by the tile that holds it, boxes batched; Kapajev
// and the parts he takes off are in kapajev.js.
import {T,group,box,cyl,batch} from './art.js'
import {floors} from './clearings.js'
import {solid} from './city.js'
import {frame,world,box as B,shelf,clear,owns,middle} from './kapajev-rules.js'

const block=0x8c8a84,dark=0x3b3a37,tar=0x262524,concrete=0x77746d,steel=0x5d646b,rust=0x7b4a2c,wood=0x8a6a44,rubber=0x1c1c1e
// The light: unlit, so the bulb glows in the dark box; a faint warm haze round it.
const bulb=new T.MeshBasicMaterial({color:0xffd884}),haze=new T.MeshBasicMaterial({color:0xffc35a,transparent:true,opacity:.1,depthWrite:false})
const ball=new T.SphereGeometry(1,10,8)
export let built=0 // how many times a tile built it (tests)

floors.push(t=>{
  if(!owns(t))return
  built++
  t.keep.push(clear)
  const base=t.height(middle.x,middle.z),g=group(t.g,frame.x,base,frame.z,frame.a)
  const put=(u,v,w,d,top)=>{const q=world(u,v);t.solids.push(solid(q.x,q.z,w,d,base+top,frame.a))}
  const {u0,u1,v,w,h,wall}=B,L=u1-u0,uc=(u0+u1)/2,top=h+.25,low=.2 // the walls reach down past the lower ground at the back
  // The ground slopes, and people and cars stand on it: the floor lies along it, so that no grass comes up through it.
  const lie=(u,v)=>{const q=world(u,v);return t.height(q.x,q.z)-base},half=w/2
  const [a,b,c,d]=[lie(u0,v-half),lie(u0,v+half),lie(u1,v-half),lie(u1,v+half)],along=(c+d-a-b)/2/L,across=(b+d-a-c)/2/w
  const on=(u,q)=>(a+b+c+d)/4+(u-uc)*along+(q-v)*across,flat=o=>{o.rotation.set(-Math.atan(across),0,Math.atan(along));return o}
  // Walls and roof: the back wall and the two sides, the roof a little over them, the lintel over the door.
  box(g,block,u0-wall/2,(top-low)/2,v,wall,top+low,w+wall*2)
  for(const s of [-1,1])box(g,block,uc,(top-low)/2,v+s*(w/2+wall/2),L,top+low,wall)
  box(g,tar,uc+.15,top+.06,v,L+wall+.5,.12,w+wall*2+.3)
  box(g,block,u1-.1,h+.12,v,.2,.26,w)
  // The door rolled up under the roof, its rail on each side.
  box(g,steel,u1-.9,h-.04,v,1.5,.06,w-.1)
  for(const s of [-1,1])box(g,dark,u1-1.6,h-.06,v+s*(w/2-.05),3,.05,.05)
  // The dark inside of the walls and the floor with its oil stains.
  box(g,dark,u0+.01,(h-low)/2,v,.02,h+low,w-.02)
  for(const s of [-1,1])box(g,dark,uc,(h-low)/2,v+s*(w/2-.01),L-.02,h+low,.02)
  flat(box(g,concrete,uc,on(uc,v)+.02,v,L,.04,w))
  for(const [du,dv,r] of [[1.2,.3,.6],[-.8,-.5,.45],[.2,.8,.35]])flat(cyl(g,0x22201d,uc+du,on(uc+du,v+dv)+.045,v+dv,r*2,.01,r*1.4))
  // The shelf: four steel posts and three boards on the back wall.
  {
    const {u:su,v:sv,w:sw,levels}=shelf
    for(const dv of [-sw/2,sw/2])for(const du of [-.22,.22])box(g,steel,su+.22+du,1.05,sv+dv,.04,2.1,.04)
    for(const y of levels)box(g,steel,su+.22,y,sv,.48,.03,sw+.06)
    put(su+.22,sv,.5,sw+.1,2.1)
  }
  // A crate by the door side, a stack of old tyres in the other front corner, a canister and a hook on the wall.
  box(g,wood,u0+1.1,.33+on(u0+1.1,v-1.9),v-1.9,.7,.6,.6);put(u0+1.1,v-1.9,.7,.6,.6)
  for(let i=0;i<4;i++)cyl(g,rubber,u1-.7,.14+on(u1-.7,v+1.9)+i*.21,v+1.9,.62,.2,.62)
  put(u1-.7,v+1.9,.66,.66,.9)
  box(g,rust,u0+.4,.25+on(u0+.4,v+.6),v+.6,.32,.44,.2)
  box(g,steel,u0+.04,1.6,v+1.2,.05,.05,.3)
  // The cord and the bulb.
  cyl(g,dark,uc-1,h-.2,v,.012,.4,.012)
  batch(g)
  const lamp=new T.Mesh(ball,bulb);lamp.position.set(uc-1,h-.45,v);lamp.scale.setScalar(.06);g.add(lamp)
  const glow=new T.Mesh(ball,haze);glow.position.copy(lamp.position);glow.scale.setScalar(.55);g.add(glow)
  // Solid walls, so a car stops at them; the roof keeps the rain off.
  put(u0-wall/2,v,wall,w+wall*2,top)
  for(const s of [-1,1])put(uc,v+s*(w/2+wall/2),L,wall,top)
  {const q=world(uc,v);(t.covers??=[]).push(solid(q.x,q.z,L,w,base+top,frame.a))}
})
