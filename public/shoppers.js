// B1475: window shoppers and queues at the doors of the places near the player (shoppers-rules.js says who stands
// where). A door decides when it comes within reach and keeps that until the player has left it behind, so nobody
// pops up or vanishes in view; at most the quality tier's number of people, the nearest doors first. They stand
// still, posed once, and step aside for a player like other bystanders (bystanders.js).
import {T,walkerSteps,dispose} from './art.js'
import {begin} from './build-steps.js'
import {stand} from './bystanders.js'
import {folk} from './folk.js'
import {wardrobe} from './crowd.js'
import {poseNpc} from './npc-motion.js'
import {spot} from './throng-rules.js'
import {at as hour} from './throng.js'
import {people,near,gone,mostFor} from './shoppers-rules.js'
import {inside,distance} from './shapes.js'
import {onFrame,testApi,p,w,town,outside,floor,G,seldom,inTime} from './game.js'

const built=new Map(),decided=new Map()
let next=0
const key=door=>door.x.toFixed(1)+','+door.z.toFixed(1)
const blocked=t=>(x,z)=>t.solids.some(b=>inside(b,x,z,.3))||t.ways.some(q=>q.width>=3&&distance(q.line,x,z,q.width/2+.6)<q.width/2+.3)
// B1982: those of one door at a time, a step of them a picture (each of them took up to 15 ms); they are seen when all are there.
let making=null // {id,list,g,steps}
function* build(g,id,list){
  const actors=[]
  for(const q of list){actors.push(yield* walkerSteps(g,q.seed%4,wardrobe(q.seed%9973),true));yield}
  const figures=list.map((q,i)=>{
    const actor=stand(actors[i])
    actor.position.set(q.x,floor(q.x,q.z),q.z);actor.rotation.y=q.a
    poseNpc(actor.userData.joints,0,0,0)
    if(q.kind==='window'){actor.userData.joints.body.rotation.x=.05}
    return folk(actor,{lines:['Vaatan ainult.','Kas see järjekord üldse liigub?','Hinnad on jälle tõusnud.']}) // B1920
  })
  outside.add(g);built.set(id,{g,figures,list})
}
function further(){
  begin()
  if(making.steps.next().done){making=null;next=0} // the next door's at once
}
const leave=()=>{if(making)dispose(making.g);making=null}
function drop(id){dispose(built.get(id).g);built.delete(id)}
onFrame(344,()=>{
  const city=p.room==='city'&&!w.game
  if(!city){for(const id of [...built.keys()])drop(id);decided.clear();leave();return seldom}
  if(making)further()
  const now=performance.now()
  if(now<next)return making?undefined:inTime((next-now)/1000)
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
  const most=mostFor(G.quality),keep=new Set()
  let standing=making?making.list.length:0
  for(const q of built.values())standing+=q.list.length
  for(const {door,t} of doors){
    const id=key(door)
    if(!decided.has(id))decided.set(id,people(door,hour,spot(door.x,door.z,t),blocked(t)))
    const list=decided.get(id)
    if(built.has(id)||making?.id===id)keep.add(id)
    else if(list.length&&standing+list.length<=most){
      standing+=list.length;keep.add(id) // its place is taken, also while another door's are made
      if(!making){const g=new T.Group();making={id,list,g,steps:build(g,id,list)}}
    }
  }
  // Out of reach: gone once it is far enough off not to be seen vanishing.
  for(const id of [...built.keys()]){
    const [x,z]=id.split(',').map(Number)
    if(!keep.has(id)&&Math.hypot(x-p.x,z-p.z)>55)drop(id)
  }
  if(making&&!keep.has(making.id))leave()
  for(const id of [...decided.keys()]){const [x,z]=id.split(',').map(Number);if(Math.hypot(x-p.x,z-p.z)>gone)decided.delete(id)}
})
testApi({shoppers:{get groups(){return [...built.values()].map(q=>q.list.map(o=>({...o})))}}})
