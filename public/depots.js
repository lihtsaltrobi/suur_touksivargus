// B1790: the homes of the police, the fire brigade and the ambulances (server/depots.json, depot-rules.js). A few empty
// vehicles stand in the yard of each while its tile is loaded, the same for everybody; one that goes out on a call
// (callout.js) is taken out of its place, and stands there again once it is back or nobody looks.
import {group,dispose,vehicle,box,orb,sign} from './art.js'
import {blender} from './sport-model.js'
import {rescueLetters} from './trucks-art.js'
import {patrolCar,bulbs} from './patrol.js'
import {ambulanceCar} from './van-art.js'
import {slab} from './props-rules.js'
import {homeOf,nearestOf,sizes} from './depot-rules.js'
import {onFrame,onSetup,testApi,G,p,w,town,outside,floor,seldom} from './game.js'

let homes=[]
onSetup(()=>{fetch('/depots').then(r=>r.json()).then(list=>{homes=list.map(homeOf)}).catch(()=>{})})
export const homeNear=(kind,x,z)=>nearestOf(homes,kind,x,z)
// The fire engine (B1194), its letters and its two lamps.
export function fireEngine(parent){
  const g=group(parent)
  vehicle(g,'FireEngine',0xc81d25) // trucks-art.js
  if(blender.Lorry){g.add(rescueLetters());return {g,lights:bulbs(g,.6,2.885,-3.15)}} // B1820: on the bar of the model
  box(g,0x1d2733,0,2.8,-3.15,1.5,.1,.32)
  const lights=[orb(g,0x3d8bff,-.5,2.92,-3.15,.32,.2,.3),orb(g,0x3d8bff,.5,2.92,-3.15,.32,.2,.3)]
  for(const d of [-1,1])sign(g,'PÄÄSTE',d*1.3,1.9,.6,2.2,.48,'#c81d25','#ffffff').rotation.y=d*Math.PI/2
  return {g,lights}
}
const makers={
  // An estate or two and a van in a police yard.
  police(g,k){patrolCar(g,0,0,k===1?'Van':'Car')},
  fire(g){for(const l of fireEngine(g).lights)l.visible=false},
  ambulance(g){ambulanceCar(g)},
}
const high={police:1.6,fire:3,ambulance:2.4}
const key=b=>Math.round(b.x)+','+Math.round(b.z)
const stood=new Map(),out=new Map() // tile → {built, list}; place → null while its vehicle is away, the place once it may stand there again
function put(q,on){
  if(q.on===on)return
  q.on=on;q.g.visible=on
  const {props}=q.t
  if(on)props.push(q.slab);else{const i=props.indexOf(q.slab);if(i>=0)props.splice(i,1)}
  props.version=(props.version||0)+1
}
export const placeOut=b=>out.has(key(b))
// Whether a vehicle stands in that place now, on this page.
export const stands=b=>[...stood.values()].some(s=>s.list.some(q=>q.on&&key(q.b)===key(b)))
// Takes the vehicle out of its place, and puts it back there once nobody looks.
export function takeOut(b){
  out.set(key(b),null)
  for(const s of stood.values())for(const q of s.list)if(placeOut(q.b))put(q,false)
}
export function bringBack(b){if(out.has(key(b)))out.set(key(b),b)}
let hidden=()=>true
export const bindSight=f=>{hidden=f} // callout.js unwatched
function raise(t){
  const list=[]
  for(const h of t.depots||[])h.bays.forEach((b,k)=>{
    if(Math.round(b.x/300)*300!==t.x||Math.round(b.z/300)*300!==t.z)return
    const [W,L]=sizes[h.kind],c=Math.cos(b.a),s=Math.sin(b.a),at=v=>floor(b.x-s*v,b.z-c*v),side=u=>floor(b.x+c*u,b.z-s*u)
    const y=floor(b.x,b.z),g=group(outside,b.x,y+.06,b.z,b.a);g.rotation.order='YXZ'
    g.rotation.x=Math.atan2(at(L*.32)-at(-L*.32),L*.64);g.rotation.z=Math.atan2(side(W*.4)-side(-W*.4),W*.8)
    makers[h.kind](g,k)
    const q={t,b,g,kind:h.kind,on:false,slab:slab(b.x,b.z,W-.15,L-.2,y+high[h.kind],b.a)}
    put(q,!placeOut(b));list.push(q)
  })
  stood.set(t,{built:t.built,list})
}
const lower=(t,s)=>{for(const q of s.list)dispose(q.g);stood.delete(t)}
let next=0
onFrame(487.9,()=>{
  for(const [t,s] of stood)if(town.current(t.x,t.z)!==t||t.built!==s.built)lower(t,s)
  if(p.room!=='city'||w.game)return seldom
  for(const t of town.tiles.values())if(t.built&&t.depots?.length&&!stood.has(t))raise(t)
  if(!out.size)return seldom // a tile that comes or goes wakes it
  if(G.elapsed<next)return
  next=G.elapsed+.4
  const here=new Map()
  for(const s of stood.values())for(const q of s.list)here.set(key(q.b),q)
  for(const [k,b] of out){
    const q=here.get(k)
    if(b&&(!q||hidden({...q.b,y:floor(b.x,b.z)},q.kind)))out.delete(k)
    if(q)put(q,!placeOut(q.b))
  }
},{turn:true})
testApi({depots:{get homes(){return homes},get parked(){return [...stood.values()].flatMap(s=>s.list).map(q=>({x:q.b.x,z:q.b.z,a:q.b.a,on:q.on}))},placeOut}})
