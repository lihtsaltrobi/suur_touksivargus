// B2127: which car models (sport-model.js) are in, minded twice a second: those of the kinds that stand and drive about the player
// and where they are heading, of the shared cars and the other players near (a new tile waits for its own: car-wait.js).
// What nobody has needed for KEEP ms and no car in the city wears goes again, with the shapes made of it. So with any number of kinds
// some ten are in at a time.
import {net,p,town,w,onFrame,testApi} from './game.js'
import {carRows,kindsBy} from './car-mix-rules.js'
import {need,bring,letGo,isSome,present,preparing,counts} from './sport-model.js'
import {sharedList} from './shared-list.js'
import {velocity} from './tile-ahead.js'
import {worn} from './vehicles-art.js'
import {dropJoined} from './unseen.js'
import {readied} from './precompile.js'

const SIGHT=700,AHEAD=[12,25] // metres about the player; seconds on the way
const KEEP=180e3,SHORT=20e3,MOST=12 // ms unneeded until one goes, and with more than MOST of them in
// The new meshes go through their first drawing before a car uses them (WebGPU: webgpu-ahead.js; WebGL has the program already).
preparing(list=>readied(list.filter(o=>o.isMesh).map(o=>[o,o.material])))

const rides=sharedList('ride:'),moving=velocity()
let kinds=null,at=null,next=0
function look(now){
  const {x,z}=p,[vx,vz]=moving(x,z,now)
  if(!at||Math.abs(at.x-x)+Math.abs(at.z-z)>40||at.rows!==carRows()){
    at={x,z,rows:carRows()};kinds=kindsBy(x,z,SIGHT,350)
    if(vx*vx+vz*vz>9)for(const s of AHEAD)for(const type of kindsBy(x+vx*s,z+vz*s,SIGHT,350))kinds.add(type)
  }
  for(const type of kinds)need(type,false,now)
  for(const v of rides(net.state))if(isSome(v.type)&&Math.abs(v.x-x)<300&&Math.abs(v.z-z)<300)need(v.type,false,now)
  for(const q of net.players)if(q.ride&&isSome(q.ride)&&Math.abs(q.x-x)<600&&Math.abs(q.z-z)<600)need(q.ride,false,now)
  if(p.ride)need(p.ride,false,now)
}
// The types a car in the city has, driven or standing (a standing one far off wears a shape of its tile's).
function used(){
  const out=worn()
  for(const t of town.tiles.values())for(const list of [t.standing,t.decked])if(list)for(const q of list)out.add(q.type)
  return out
}
function tidy(now){
  const list=present(),old=list.filter(q=>now-q.at>(list.length>MOST?SHORT:KEEP)).sort((a,b)=>a.at-b.at);if(!old.length)return
  const held=used()
  for(const q of old){
    if(held.has(q.type)){q.at=now;continue}
    letGo(q.type);dropJoined('car '+q.type);return // one a time
  }
}
onFrame(199.6,()=>{
  bring()
  const now=performance.now();if(now<next||!town)return
  next=now+500
  if(!w.game&&p.room==='city')look(now)
  tidy(now)
})
testApi({carModels:()=>({...counts,kinds:kinds?[...kinds]:[],in:present().map(q=>q.type)})})
