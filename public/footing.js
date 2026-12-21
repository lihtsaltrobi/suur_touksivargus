// B1112 (M030): each player on foot walks by what is under its feet (footing-rules.js): asked of surface.js a few
// times a second, eased in and out, laid on top of the walk sync.js posed (470) before the lean (472); the player's
// own pace goes into movement.js as G.footing. Wet ground hunches only while it rains.
import {surfaceAt} from './surface.js'
import {today} from './weather.js'
import {footing,toward,paceOf,lay} from './footing-rules.js'
import {G,onFrame,p,w,net,testApi} from './game.js'

const state=new WeakMap(),every=.15
let forced=null
const off=q=>!q||q.ride||q.seat||q.swimming||q.climb||q.hang||q.dead>0||q.fall&&net.now()-q.fall<1650||q.bench||q.stand||q.act
onFrame(471,dt=>{
  if(!(dt>0))return
  const city=!w.game&&p.room==='city',others=new Map(w.others.map(q=>[q.id,q]))
  for(const [id,o] of G.actors){
    const q=id==='me'?p:others.get(id)
    let s=state.get(o)
    if(!s)state.set(o,s={kind:null,w:0,at:0,way:null})
    const on=city&&!off(q)&&q.room!=='interior'
    if(on&&G.elapsed>=s.at){
      s.at=G.elapsed+every
      const kind=forced??surfaceAt(o.position.x,o.position.y,o.position.z)
      const way=kind==='wet'&&!(today.rain>.2)?null:footing(kind)
      if(way!==s.way){if(s.w<.05||!s.way){s.way=way;s.kind=kind}else{s.next=way;s.nextKind=kind}}
      else s.next=undefined
    }
    // Out of one way into another: the old one eases out first.
    const want=on&&s.way&&s.next===undefined?1:0
    s.w=toward(s.w,want,dt)
    if(s.w<.02&&s.next!==undefined){s.way=s.next;s.kind=s.nextKind;s.next=undefined}
    // B1090: matched legs take shorter and higher steps themselves, so the feet do not slide.
    const m=o.match?.on?o.match:null
    if(m){m.stride=s.way?1+(s.way.stride-1)*s.w:1;m.lift=s.way?s.way.lift*s.w*1.5:0}
    if(s.w>.01&&o.body&&!o.pose)lay(o.body.userData.joints,s.way,s.w,!m)
    if(id==='me')G.footing=paceOf(s.way,s.w)
  }
})
testApi({footing:{force(k){forced=k},of:o=>state.get(o)||null,get pace(){return G.footing??1}}})
