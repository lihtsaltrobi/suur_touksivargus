// B1099 (M014): the feet of a walking player stay put on the ground while they bear the figure (foot-lock-rules.js).
// After sync.js has posed the figures by their walk clock (470) and they lean (472), before each foot is set on its
// own ground (foot-plant.js, 474). Every screen works it out from where the figure is, so another player's feet hold
// on this screen as the player's own do on theirs. Nothing is sent.
import {G,onFrame,p,w,net,camera,testApi} from './game.js'
import {hold} from './foot-lock-rules.js'
import {rate} from './footfall-rules.js'
import {walk} from './footfall.js'
import {fallen} from './bodies.js'

const near=40,memory=new WeakMap()
let off=false,last=null
const busy=q=>!q||q.ride||q.seat||q.bench||q.stand||q.swimming||q.climb||q.hang||q.mantle||q.jump||q.act||q.dead>0||fallen(q,net.now())
onFrame(473,dt=>{
  last=null
  if(off||w.game||p.room!=='city')return
  const others=new Map(w.others.map(q=>[q.id,q]))
  for(const [id,o] of G.actors){
    const q=id==='me'?p:others.get(id),j=o.body?.userData.joints
    // B1090: a figure whose motion is matched has its feet held there (motion-match-rules.js).
    if(o.match?.on){memory.delete(o);continue}
    if(!j?.legs||o.pose||o.act||busy(q)||(q===p&&(G.air>0||G.grounded===false)))continue
    if(o.position.distanceTo(camera.position)>near){memory.delete(o);continue}
    const clock=q===p?walk.clock:o.walk?.clock
    if(!Number.isFinite(clock))continue
    const legs=memory.get(o)||[{},{}];memory.set(o,legs)
    // Walking in place against a wall the cycle goes on with no ground to hold the feet to.
    const walking=!!q.moving&&(o.pace||0)>.3
    for(let i=0;i<2;i++){
      const l=j.legs[i],k=j.shins[i]
      const r=hold(legs[i],i?1:-1,{leg:l.rotation.x,knee:k.rotation.x,spread:l.rotation.z},clock*rate+i*Math.PI,o.position.x,o.position.z,o.rotation.y,walking,dt)
      l.rotation.x=r.leg;k.rotation.x=r.knee;l.rotation.z=r.spread
    }
    if(id==='me')last=legs.map(s=>({w:s.w||0,at:s.at?{...s.at}:null}))
  }
})
testApi({footLock:{get mine(){
  const m=G.actors.get('me')?.match
  return m?.on?[0,1].map(i=>({w:m.held[i]?m.w[i]:0,at:m.held[i]?{x:m.plant[i*2],z:m.plant[i*2+1]}:null})):last},set off(v){off=!!v}}})
