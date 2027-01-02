// B2444: somebody who wants something, seen without a mark over the head: they wave, near by they call, by night a lantern burns beside
// them, and when they are helped they throw up their arms. For people who have their pose already (care-art.js and others): it is laid
// over that pose each picture. Who waits in a scene of its own is made by plea.js.
//   const c=caller(fig,['Hei, tule appi!']) · c.live(dt,asks) after the pose, each picture while the player is near · c.cheer() · c.clear()
import {litLevel,dispose} from './art.js'
import {gestures,mind,notice,line,far,SAY} from './plea-rules.js'
import {bubble,clearBubbles} from './chats-bubble.js'
import {lanternAt} from './plea.js'
import {G,distance} from './game.js'
const turned=(o,q,i,k)=>o.rotation.set(o.rotation.x+(q[i]-o.rotation.x)*k,o.rotation.y+(q[i+1]-o.rotation.y)*k,o.rotation.z+(q[i+2]-o.rotation.z)*k)
export function caller(fig,lines=[],{seed=0,says=true}={}){
  const s=mind();let t=seed%20,k=0,cheers=-9,lamp=null,name='wave'
  return {
    fig,mind:s,
    get waving(){return k>.5},
    cheer(){cheers=G.elapsed},
    live(dt,asks){
      const d=distance(fig.position),glad=G.elapsed-cheers<2.6,night=asks&&d<far&&litLevel.value>.25
      if(night!==!!lamp){if(lamp){dispose(lamp);lamp=null}else lamp=lanternAt(fig)}
      if(d>far){k=0;return}
      t+=dt
      const n=asks?notice(s,d,t):null,on=glad||n?.does==='wave'
      if(!asks&&!glad)s.seen=null
      if(glad)name='cheer';else if(on)name='wave'
      k+=((on?1:0)-k)*Math.min(1,dt*7)
      if(n?.says&&says&&lines.length){const was=s.n,text=line(s,lines,t,seed);if(!bubble(fig,text,SAY(text),fig,true)){s.n=was;s.quiet=t+1}}
      if(k<.02)return
      const j=(fig.body||fig).userData.joints,q=gestures[name](t)
      if(!j?.arms)return
      turned(j.arms[1],q,0,k);turned(j.forearms[1],q,3,k)
      if(name==='cheer'){turned(j.arms[0],q,6,k);turned(j.forearms[0],q,9,k)}
    },
    clear(){clearBubbles(fig);if(lamp){dispose(lamp);lamp=null}},
  }
}
