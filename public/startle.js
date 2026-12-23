// B1180 (M112): passers-by hear shots and blasts and see fights (startle-rules.js). Every client hears the same
// shots (weapons-play.js trace), blasts (blast) and blows (melee.js), so it frightens its own walkers; road-art.js
// runs them off or stops them by rec.fright. Walkers in a conversation (talk.js) or reeling from a knock keep that.
import {kinds} from './startle-rules.js'
import {G,town,w,testApi} from './game.js'
import {remember} from './grudge.js'
import {spook} from './animal-fear.js'
import {heedBy} from './temper-rules.js'
import {temperOf,startled} from './temper.js'

// B1785: others who want to hear them: functions (x, z, kind).
export const hearers=new Set()
export function startle(x,z,kind,mine=false){
  if(w.game||!kinds[kind]||!Number.isFinite(x)||!Number.isFinite(z))return 0
  spook(x,z,kind) // B1187: the street animals hear it too
  for(const f of hearers)f(x,z,kind)
  let n=0
  for(const t of town.tiles.values())for(const o of t.walkers){
    if(!o.actor?.visible||o.talking||!o.route||G.reactions.has(o.id))continue
    const v=o.actor.position,act=heedBy(kind,Math.hypot(v.x-x,v.z-z),temperOf(o)) // B1182: by its temper
    if(!act||act==='look'&&o.fright&&!o.fright.look)continue // one running away does not stop to look
    o.fright=act==='run'?{x,z}:{x,z,look:kinds[kind].watch}
    if(mine&&act==='run'&&kind!=='fight')remember(o.id,'scared') // B1181: frightened by this player
    startled(o,act,kind) // B1182: the feeling it stirs (temper.js)
    n++
  }
  return n
}
testApi({startle:{startle,state:id=>{for(const t of town.tiles.values())for(const o of t.walkers)if(o.id===id)return o.fright||null;return null}}})
