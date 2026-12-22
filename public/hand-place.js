// B1158 (M090): after the riders and the carriers are posed (sync.js 470, cycle.js 471, the lean 472, the feet 474),
// each palm is put on its grip or on the side of the crate (hand-place-rules.js): the players and the street's riders
// within 40 m of the camera. Nothing is sent: every screen works it out from the pose.
import {T} from './art.js'
import {G,onFrame,w,p,camera,town,testApi} from './game.js'
import {spot,lay,onBar} from './hand-place-rules.js'

const near=40,v=new T.Vector3()
let off=false
// frame: the group the spot's coordinates are in; root: the figure's top group, brought up to date first.
export function hold(root,frame,joints,type){
  const {arms,forearms}=joints||{}
  if(!arms||!forearms)return false
  root.updateMatrixWorld(true)
  for(const i of [0,1]){
    const q=spot(type,i?1:-1);if(!q)return false
    const s=onBar(type,q,frame.userData.steered) // B1822: round with the handlebar (parts.js)
    v.set(...s);frame.localToWorld(v);arms[i].parent.worldToLocal(v).sub(arms[i].position)
    lay(arms[i],forearms[i],v)
  }
  return true
}
const close=o=>o.position.distanceTo(camera.position)<near
onFrame(475,()=>{
  if(off||w.game||p.room!=='city')return
  const others=new Map(w.others.map(q=>[q.id,q]))
  for(const [id,o] of G.actors){
    const q=id==='me'?p:others.get(id)
    if(!q||!o.body||o.pose||o.act||!o.body.visible||!close(o))continue
    if(q.carry&&o.load)hold(o,o,o.body.userData.joints,'crate')
    else if(q.ride&&spot(q.ride,1))hold(o,o.bike||o,o.body.userData.joints,q.ride)
  }
  for(const t of town.tiles.values())for(const rec of t.walkers){
    const o=rec.actor
    if(rec.mount&&spot(rec.mount.type,1)&&o?.visible&&!o.userData.unseen&&close(o))hold(o,o,o.userData.joints,rec.mount.type)
  }
})
testApi({handPlace:{set off(x){off=!!x}}})
