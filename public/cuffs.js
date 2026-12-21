// B1666: the arrest played as a struggle (cuffs-rules.js). police-play.js hands each frame the number of officers
// holding the player in reach; this runs the pin, the cuffing and the hogtie, takes the player's Space presses as
// the struggle, and tells police-play.js to shove the officers off, to raise the wanted level or to make the
// arrest. The player's pose travels in the snapshot as act {k:'pinned'|'tied', t} (fists.js validAct lets these
// through), so everyone sees the same figure on the ground; cuffs-pose.js draws it in sync.js.
import {fresh,advance,kinds,cuffTime} from './cuffs-rules.js'
import {cuffPose} from './cuffs-pose.js'
export {cuffPose}
import {toast} from './hud.js'
import {G,onKey,testApi,p,w,net} from './game.js'

let s=fresh(),presses=0,hooks={arrest(){},shove(){},resisted(){}},lastToast=0
export const isCuff=k=>kinds.includes(k)
export const holding=()=>s.k==='pinned'||s.k==='tied'
export const state=()=>s
export function bind(h){hooks={...hooks,...h}}

function setAct(k){p.act=k?{k,t:net.now()}:null;net.update()}
// police-play.js, every frame: officers is how many hold the player within reach.
export function takedown(dt,officers){
  const was=s
  s=advance(s,dt,officers,presses);presses=0
  G.pinned=holding()
  if(s.k!==was.k){
    if(s.k==='pinned'){setAct('pinned');toast('Politseinik surus su maha · rabele: Space')}
    else if(s.k==='tied'){setAct('tied');toast('Raudus · kitseks seotud')}
    else setAct(null)
  }
  if(s.freed){toast('Rabelesid lahti!');hooks.resisted()}
  if(s.done)hooks.arrest()
  if(s.k==='pinned'&&G.elapsed-lastToast>.5){
    lastToast=G.elapsed
    const bar=n=>'▓'.repeat(Math.round(n*8))+'░'.repeat(8-Math.round(n*8))
    toast('Raudu pannakse '+bar(s.progress)+' · rabele Space '+bar(s.resist))
  }
}
// The chase ended some other way (the player went down, a game, a teleport): nothing holds any more.
export function release(){if(holding())setAct(null);s=fresh();G.pinned=false}

// Space while pinned is a struggle, not a jump: before the held keys (keys.js 80); keys.js 60 is P only.
onKey(60.5,e=>{if(s.k==='pinned'&&e.code==='Space'&&!w.game){presses++;return true}})

testApi({cuffs:{get state(){return s},takedown,release,struggle:(n=1)=>{presses+=n},cuffTime,
  // A demo for pictures: the pose without any officer.
  demo(k){s={...fresh(),k:k||'free'};G.pinned=holding();setAct(holding()?k:null)}}})
