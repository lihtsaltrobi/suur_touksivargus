// B1182 (M114): passers-by's tempers and feelings (temper-rules.js). startle.js asks how far each hears a noise and
// stirs the feeling; here, once a frame after the walkers have their places, poses and the eyes' turn (eyes.js at
// 480), a feeling shows in its pose, a cheerful walker meeting the player's eye waves and greets, and one that has
// to squeeze past a player standing still speaks to the player by its temper.
import {G,town,w,p,onFrame,testApi} from './game.js'
import {close as nearby} from './near-ones.js' // B1982
import {bubble} from './valka.js'
import {grudgeOf} from './grudge.js'
import {temper,meeting,stirred,last,line,pose,lines,greetAgain,wayAgain,greetNear,squeeze,still,crowd,paced} from './temper-rules.js'

const counts={fear:0,anger:0,joy:0,way:0}
let speed=0,was=null
export const temperOf=o=>o.temper??=o.officer?'bold':temper(o.id)
// A feeling starts in walker o: it shows for a while and says its line if it is in sight.
export function feel(o,what,kind=null,says=null){
  const now=G.elapsed
  if(o.feel?.what===what&&now<o.feel.until)return
  o.feel={what,at:now,until:now+last[what]}
  counts[what]++
  const say=says??line(what,temperOf(o),o.id,kind)
  if(say)bubble(o.actor,say)
}
// After startle.js has set the walker's fright (act on kind).
export function startled(o,act,kind){
  const f=stirred(temperOf(o),act,kind)
  if(f)feel(o,f,kind)
}
onFrame(481,dt=>{
  if(w.game)return
  const now=G.elapsed,city=p.room==='city'&&!p.ride&&Number.isFinite(p.x)
  if(city){speed=was?paced(speed,Math.hypot(p.x-was.x,p.z-was.z),dt):0;was={x:p.x,z:p.z}}else was=null
  for(const o of nearby().walkers){
    if(!o.actor.visible||o.talking)continue
    const v=o.actor.position
    const near=city&&Math.abs(v.x-p.x)<greetNear&&Math.abs(v.z-p.z)<greetNear
    if(near&&!o.fright&&!G.reactions.has(o.id)){
      const ty=temperOf(o)
      // A cheerful one meeting the eye of a player who is not aiming, wanted or remembered for trouble.
      if(ty==='cheerful'&&meeting(o.contact)&&!p.aim&&!(w.wanted>0)&&!grudgeOf(o.id)&&!(now<(o.greeted??-1e9)+greetAgain)){o.greeted=now;feel(o,'joy')}
      // One squeezing past a player who stands still in its way.
      o.squeezed=Math.hypot(v.x-p.x,v.z-p.z)<squeeze&&speed<still?(o.squeezed||0)+dt:0
      if(o.squeezed>crowd&&!(now<(o.spoke??-1e9)+wayAgain)&&lines.way[ty]){
        o.spoke=now;counts.way++;if(ty==='grumpy')feel(o,'anger',null,lines.way.grumpy);else bubble(o.actor,lines.way[ty])
      }
    }else if(o.squeezed)o.squeezed=0
    if(o.feel&&now>=o.feel.until)o.feel=null
    if(o.feel&&!o.fright?.held)pose(o.feel.what,o.actor.userData.joints,now-o.feel.at)
  }
})
testApi({temper:{of:temperOf,feel,get counts(){return {...counts}}}})
