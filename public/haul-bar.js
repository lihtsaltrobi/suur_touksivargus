// B2115: the bar with five lamps on the roof of a lorry of one's own (haul-career-rules.js kits), for everybody who sees it: hung on
// whatever figure of the lorry is drawn now, the driver's or the one that stands. Two draws, one shape for all of them.
import {T,box,cyl,group,bake,dispose} from './art.js'
import {glassLamp} from './light-kit.js'
import {bars,atWheel,me} from './haul.js'
import {G,w,net,onFrame,seldom} from './game.js'

const Y=3.98,Z=-2.45
let lamps=null
const at=new T.Matrix4()
function glass(){
  const five=()=>{const m=new T.InstancedMesh(...lamps,5);for(let i=0;i<5;i++)m.setMatrixAt(i,at.makeTranslation(-.8+i*.4,Y,Z-.075));return m} // B2410: one draw still, each a glass of its own
  if(lamps)return five()
  lamps=[new T.CircleGeometry(.125,16).rotateY(Math.PI),glassLamp(new T.MeshBasicMaterial({color:0xfff1c9,toneMapped:false}),'haul-bar',{round:.125})];return five()
}
function hang(on){
  const g=group(on),dark=0x23272d;g.name='tulelatt'
  box(g,dark,0,Y-.16,Z,2.1,.07,.09);for(const x of [-.9,.9])box(g,dark,x,Y-.33,Z+.05,.07,.36,.12)
  for(let i=0;i<5;i++)cyl(g,dark,-.8+i*.4,Y,Z,.3,.14,.3).rotation.x=Math.PI/2
  bake(g,'haul-bar');const l=glass();l.userData.shared=true;g.add(l);return g
}
const hung=new Map() // k → {g, on: the figure it hangs on}
const drop=h=>{const l=h.g.children.find(o=>o.userData.shared);l?.removeFromParent();l?.dispose();dispose(h.g)}
const bearer=k=>{
  if(k===me?.k&&atWheel())return G.actors.get('me')
  const v=net.state['ride:haul-'+k];if(!v)return null
  return v.owner!=null&&v.owner!==net.id?G.actors.get(v.owner):G.parked.get('haul-'+k)
}
onFrame(474.3,()=>{
  if(!bars.size&&!hung.size)return seldom
  for(const [k,h] of hung)if(!bars.has(k)||w.game){drop(h);hung.delete(k)}
  if(w.game)return
  for(const k of bars){
    const on=bearer(k),h=hung.get(k);if(h&&h.on===on&&h.g.parent===on)continue
    if(h)drop(h);if(on)hung.set(k,{g:hang(on),on});else hung.delete(k)
  }
})
