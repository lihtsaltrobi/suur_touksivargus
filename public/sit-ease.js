// B1162 (M094): every figure sits down and gets up over a moment (sit-ease-rules.js) on top of the pose sync.js
// (470) gave it, before the lean (472). What it reads is in every player's snapshot: bench or a seat in a train.
import {toward,mix} from './sit-ease-rules.js'
import {G,onFrame,p,w,testApi} from './game.js'

const weight=new WeakMap(),height=new WeakMap()
const sits=q=>!!q&&(q.bench||q.stand?.sit)&&!q.ride&&!q.moving&&!q.swimming
onFrame(471,dt=>{
  if(!(dt>0))return
  const others=new Map(w.others.map(q=>[q.id,q]))
  for(const [id,o] of G.actors){
    const q=id==='me'?p:others.get(id)
    if(!q||!o.body)continue
    const sitting=sits(q),was=weight.get(o),h=height.get(o)??{seat:o.position.y,ground:o.position.y}
    // A figure first seen sitting is seated already.
    const s=was==null?(sitting?1:0):toward(was,sitting,Math.min(dt,.1))
    weight.set(o,s);height.set(o,h)
    // Where it sat and where it stood, kept while it rests in either, for the height between them on the way.
    if(sitting&&s>=1)h.seat=o.position.y;else if(!sitting&&s<=0)h.ground=o.position.y
    const drop=Math.max(0,Math.min(1.2,(sitting?o.position.y:h.seat)-(sitting?h.ground:o.position.y)))
    if(!o.pose&&!q.ride&&!q.swimming)mix(o.body.userData.joints,o.body,s,sitting,drop)
  }
})
testApi({sitEase:{of:o=>weight.get(o)??null}})
