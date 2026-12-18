// B1475: window shoppers and queues at the doors of the places near the player (shoppers-rules.js says who stands
// where). A door decides when it comes within reach and keeps that until the player has left it behind, so nobody
// pops up or vanishes in view; at most the quality tier's number of people, the nearest doors first. They stand
// still, posed once, and step aside for a player like other bystanders (bystanders.js).
import {group,pedestrian,dispose} from './art.js'
import {stand} from './bystanders.js'
import {wardrobe} from './crowd.js'
import {poseNpc} from './npc-motion.js'
import {spot} from './throng-rules.js'
import {at as hour} from './throng.js'
import {people,near,gone,mostFor} from './shoppers-rules.js'
import {inside,distance} from './shapes.js'
import {onFrame,testApi,p,w,town,outside,floor,G} from './game.js'

const built=new Map(),decided=new Map()
let next=0
const key=door=>door.x.toFixed(1)+','+door.z.toFixed(1)
const blocked=t=>(x,z)=>t.solids.some(b=>inside(b,x,z,.3))||t.ways.some(q=>q.width>=3&&distance(q.line,x,z,q.width/2+.6)<q.width/2+.3)
function build(id,list){
  const g=group(outside)
  const figures=list.map(q=>{
    const actor=stand(pedestrian(g,q.seed%4,wardrobe(q.seed%9973),true))
    actor.position.set(q.x,floor(q.x,q.z),q.z);actor.rotation.y=q.a
    poseNpc(actor.userData.joints,0,0,0)
    if(q.kind==='window'){actor.userData.joints.body.rotation.x=.05}
    return actor
  })
  built.set(id,{g,figures,list})
}
function drop(id){dispose(built.get(id).g);built.delete(id)}
onFrame(344,()=>{
  const city=p.room==='city'&&!w.game
  if(!city){for(const id of [...built.keys()])drop(id);decided.clear();return}
  const now=performance.now()
  if(now<next)return
  next=now+400
  const doors=[]
  for(const t of town.tiles.values()){
    if(!t.doors||!t.built||Math.abs(t.x-p.x)>300||Math.abs(t.z-p.z)>300)continue
    for(const door of t.doors){
      if(door.info)continue
      const d=Math.hypot(door.x-p.x,door.z-p.z)
      if(d<near)doors.push({door,t,d})
    }
  }
  doors.sort((a,b)=>a.d-b.d)
  let room=mostFor(G.quality)
  const keep=new Set()
  for(const {door,t} of doors){
    const id=key(door)
    if(!decided.has(id))decided.set(id,people(door,hour,spot(door.x,door.z,t),blocked(t)))
    const list=decided.get(id)
    if(!list.length||list.length>room)continue
    room-=list.length;keep.add(id)
    if(!built.has(id))build(id,list)
  }
  for(const id of [...built.keys()]){
    if(keep.has(id))continue
    const [x,z]=id.split(',').map(Number)
    // Out of reach, or past the tier's number once it is far enough off not to be seen vanishing.
    if(Math.hypot(x-p.x,z-p.z)>55)drop(id)
  }
  for(const id of [...decided.keys()]){const [x,z]=id.split(',').map(Number);if(Math.hypot(x-p.x,z-p.z)>gone)decided.delete(id)}
})
testApi({shoppers:{get groups(){return [...built.values()].map(q=>q.list.map(o=>({...o})))}}})
