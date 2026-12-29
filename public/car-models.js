// B2127: which car models are in (car-keep.js), minded twice a second: the kinds about the player, of the shared cars and of the other
// players near (a new tile waits for its own: car-wait.js).
import {net,p,town,w,onFrame,testApi} from './game.js'
import {keeper} from './car-keep.js'
import {bring,present,preparing,counts} from './sport-model.js'
import {sharedList} from './shared-list.js'
import {velocity} from './tile-ahead.js'
import {worn} from './vehicles-art.js'
import {dealt} from './car-mix-rules.js'
import {begin} from './build-steps.js'
import {dropJoined} from './unseen.js'
import {readied} from './precompile.js'

// The new meshes go through their first drawing before a car uses them (WebGPU: webgpu-ahead.js; WebGL has the program already).
preparing(list=>readied(list.filter(o=>o.isMesh).map(o=>[o,o.material])))

const rides=sharedList('ride:'),moving=velocity(),others=new Set()
const lanes=dealt()
let next=0
// The types a car in the city has, driven or standing (a standing one far off wears a shape of its tile's).
function used(){
  const out=worn()
  for(const t of town.tiles.values())for(const list of [t.standing,t.decked])if(list)for(const q of list)out.add(q.type)
  return out
}
const models=keeper(used,type=>{dropJoined('car '+type);dropJoined('car '+type+'~')})
function look(now){
  const {x,z}=p,[vx,vz]=moving(x,z,now);others.clear()
  for(const v of rides(net.state))if(Math.abs(v.x-x)<300&&Math.abs(v.z-z)<300)others.add(v.type)
  for(const q of net.players)if(q.ride&&Math.abs(q.x-x)<600&&Math.abs(q.z-z)<600)others.add(q.ride)
  if(p.ride)others.add(p.ride)
  models.look(x,z,vx,vz,others,now)
}
onFrame(199.6,()=>{
  bring()
  const now=performance.now();if(now<next||!town)return
  begin();if(!lanes.next().done)return // B1982: a little a picture, unless a tile's build has it dealt
  next=now+500
  if(!w.game&&p.room==='city')look(now)
  models.tidy(now)
})
testApi({carModels:()=>({...counts,kinds:[...models.kinds],in:present().map(q=>q.type)})})
