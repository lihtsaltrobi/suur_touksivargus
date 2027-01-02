// B1187 (M120): street animals run from people, cars and loud sounds, and dogs bark at what rushes by
// (animal-fear-rules.js). Five times a second this looks at the players and the town's moving cars near each animal
// of the town's tiles; shots, blasts and fights come from startle.js (spook), the town cars' horns from main.js
// (honk). road-art.js runs a frightened animal along its trail by friend.fright. Like the walkers' (B1180), each
// client frightens its own animals.
import {G,town,w,onFrame,testApi,everybody,seldom,inTime} from './game.js'
import {dispose} from './art.js'
import {bark,horn} from './sound.js'
import {react,speedOf,pace,kinds,carSpeed,barkAgain} from './animal-fear-rules.js'
import {sayOver} from './chats-bubble.js'

const was=new Map(),movers=[],near=60
let next=0,runs=0,barks=0
function scare(f,act,x,z,now){
  if(f.fright)return false
  if(act==='run'){const k=kinds[f.kind];f.fright={x,z,for:k.for,run:k.run};runs++;return true}
  if(now-(f.barked??-1e9)<barkAgain)return false
  f.barked=now;barks++
  const v=f.actor.position,d=Math.hypot(v.x-w.p.x,v.z-w.p.z)
  if(d<40)bark(false,d,v)
  const h=sayOver(f.actor,'Auh!',0,1.05,0)
  setTimeout(()=>{h.removeFromParent();dispose(h)},1200)
  return true
}
const close=v=>Math.abs(v.x-w.p.x)<near&&Math.abs(v.z-w.p.z)<near
// B1800: others who hear the same sounds, the herds (herds.js): functions (x, z, kind).
export const heard=new Set()
// A sound of kind (louds) at x,z.
export function spook(x,z,kind){
  if(w.game||!Number.isFinite(x)||!Number.isFinite(z))return 0
  for(const f of heard)f(x,z,kind)
  let n=0
  for(const t of town.tiles.values())for(const f of t.animals){
    const v=f.actor.position
    if(!f.actor.visible||!close(v))continue
    const act=react(f.kind,kind,Math.hypot(v.x-x,v.z-z)*(f.ways?.bold??1)) // B1186: a shy one hears it from further off
    if(act&&scare(f,act,x,z,G.elapsed))n++
  }
  return n
}
// A town car's horn (road-art.js calls it as horn): heard by the player and by the animals near it.
export function honk(d,at){horn(d,at);if(at)spook(at.x,at.z,'horn')}
onFrame(476,()=>{
  const now=G.elapsed,p=w.p
  if(w.game||p.room!=='city')return seldom
  if(now<next)return inTime(next-now)
  next=now+.2
  movers.length=0
  for(const q of everybody()){
    if(!Number.isFinite(q.x))continue
    const id=q===p?'me':q.id,b=was.get(id),v=b?speedOf(b,q,now-b.at):0
    was.set(id,{x:q.x,z:q.z,at:now})
    movers.push({x:q.x,z:q.z,what:pace(v)})
  }
  for(const t of town.tiles.values())for(const {actor,speed,stolen} of t.cars)
    if(actor.visible&&!stolen&&(speed||0)>carSpeed&&close(actor.position))movers.push({x:actor.position.x,z:actor.position.z,what:'car'})
  for(const t of town.tiles.values())for(const f of t.animals){
    const v=f.actor.position
    if(f.fright||!f.actor.visible||!close(v))continue
    for(const m of movers){
      const act=react(f.kind,m.what,Math.hypot(v.x-m.x,v.z-m.z)*(f.ways?.bold??1))
      if(act&&scare(f,act,m.x,m.z,now))break
    }
  }
})
testApi({animalFear:{spook,honk,get runs(){return runs},get barks(){return barks}}})
