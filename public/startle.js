// B1180 (M112): passers-by hear shots and blasts and see fights (startle-rules.js). Every client hears the same
// shots (weapons-play.js trace), blasts (blast) and blows (melee.js), so it frightens its own walkers; road-art.js
// runs them off or stops them by rec.fright. Walkers in a conversation (talk.js) or reeling from a knock keep that.
import {heed,kinds} from './startle-rules.js'
import {G,town,w,testApi} from './game.js'
import {remember} from './grudge.js'
import {spook} from './animal-fear.js'

export function startle(x,z,kind,mine=false){
  if(w.game||!kinds[kind]||!Number.isFinite(x)||!Number.isFinite(z))return 0
  spook(x,z,kind) // B1187: the street animals hear it too
  let n=0
  for(const t of town.tiles.values())for(const o of t.walkers){
    if(!o.actor?.visible||o.talking||!o.route||G.reactions.has(o.id))continue
    const v=o.actor.position,act=heed(kind,Math.hypot(v.x-x,v.z-z))
    if(!act||act==='look'&&o.fright&&!o.fright.look)continue // one running away does not stop to look
    o.fright=act==='run'?{x,z}:{x,z,look:kinds[kind].watch}
    if(mine&&act==='run'&&kind!=='fight')remember(o.id,'scared') // B1181: frightened by this player
    n++
  }
  return n
}
testApi({startle:{startle,state:id=>{for(const t of town.tiles.values())for(const o of t.walkers)if(o.id===id)return o.fright||null;return null}}})
