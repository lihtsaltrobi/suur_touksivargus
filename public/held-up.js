// B1179 (M111): passers-by react to a gun aimed at them (held-up-rules.js). Any player's aim counts (p.aim, and the
// others' snapshots): the nearest walker on its line stops and faces the gun by B1180's look (road-art.js
// rec.fright, kept while it lasts), puts its hands up and says so, and runs off when it lasts or the gun comes close.
import {G,town,w,onFrame,testApi} from './game.js'
import {bubble} from './valka.js'
import {remember} from './grudge.js'
import {aimedAt,next,line,up,reach} from './held-up-rules.js'

const held=new Map()
let runs=0
function hands(o){
  const j=o.actor.userData.joints
  if(!j?.arms)return
  for(let i=0;i<2;i++){j.arms[i]?.rotation.set(...up[i].arm);j.forearms[i]?.rotation.set(...up[i].fore)}
}
// After the town's walkers have their places and poses for this frame (city.js at 100).
onFrame(473,()=>{
  if(w.game)return
  const now=G.elapsed,p=w.p
  const aimers=[p,...w.others].filter(q=>q.aim&&!q.ride&&Number.isFinite(q.x)&&Number.isFinite(q.a)&&(q!==p||p.room==='city'))
  const on=new Map()
  if(aimers.length)for(const t of town.tiles.values())for(const o of t.walkers){
    if(!o.actor.visible||o.talking||G.reactions.has(o.id)||o.fright&&!o.fright.look)continue
    const v=o.actor.position
    for(const q of aimers){
      const dx=v.x-q.x,dz=v.z-q.z
      if(Math.abs(dx)>reach||Math.abs(dz)>reach||Math.abs(v.y-(q.y??v.y))>4||!aimedAt(q.a,dx,dz))continue
      const d=Math.hypot(dx,dz),b=on.get(q)
      if(!b||d<b.d)on.set(q,{o,d})
    }
  }
  const aimed=new Map()
  for(const [q,{o,d}] of on)aimed.set(o,{q,d})
  for(const o of new Set([...held.keys(),...aimed.keys()])){
    const s=held.get(o)??{since:null,lost:null,q:null},a=aimed.get(o)
    if(a)s.q=a.q
    const q=s.q,act=next(s,!!a,a?a.d:Infinity,now)
    if(act==='hold'){
      if(!held.has(o)){held.set(o,s);bubble(o.actor,line(o.id))}
      if(o.fright?.held){o.fright.x=q.x;o.fright.z=q.z}else o.fright={x:q.x,z:q.z,look:1e9,held:true}
      hands(o)
    }else{
      held.delete(o)
      if(act==='run'){o.fright={x:q.x,z:q.z};runs++;bubble(o.actor,'Appi!');if(q===p)remember(o.id,'scared')}
      else if(o.fright?.held)o.fright=null
    }
  }
})
testApi({heldUp:{get count(){return held.size},get runs(){return runs},state:o=>held.get(o)||null}})
