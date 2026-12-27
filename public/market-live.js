// B1688: what moves on the Christmas market: the hour's light in its lamps, the carousel, the steam, and the shoppers at
// the counters. Those are one mesh (market.js); while a player is near each has a place in local-npcs.js, so that shots,
// blows and cars hit them like the passers-by: the one hit leaves the mesh, a figure in the same clothes falls there, and
// after a while the shopper is back. Local to each browser. Nothing runs while no built tile holds the market.
import {T,figure,dispose} from './art.js'
import {locals} from './local-npcs.js'
import {stand} from './bystanders.js'
import {fall,awayFrom} from './falls.js' // B1810
import {daylightAt} from './clock.js'
import {built,dressed} from './market.js'
import {shared,marketLight} from './market-art.js'
import {square} from './market-layout.js'
import {G,onFrame,testApi,p,w,net,outside,seldom} from './game.js'

const near=55,downFor=30000,round=26 // m from the square, ms on the ground, s for a turn of the carousel
let on=null
// Writes shopper q's corners into the mesh, or takes them out (all in one point).
function show(m,q,yes){
  const at=m.folk.geometry.attributes.position,a=at.array,i=q.from*3,n=q.count*3
  if(yes)a.set(q.kept,i)
  else{q.kept=a.slice(i,i+n);a.fill(0,i,i+n)}
  at.addUpdateRange(i,n);at.needsUpdate=true
}
function hit(m,e,kind,from){
  if(e.down)return
  const q=e.q
  e.down=true;e.at=net.now();show(m,q,false)
  const o=e.fallen=figure(outside,q.seed%4,dressed(q.seed));o.position.set(q.x,q.y,q.z);o.rotation.y=q.a
  fall(o,o,{how:kind,way:awayFrom(from,o.position)})
}
function rise(m,e){
  if(e.fallen){dispose(e.fallen);e.fallen=null}
  if(e.q.kept){show(m,e.q,true);e.q.kept=null}
  e.down=false
}
function open(m){
  const list=m.people.map(q=>{
    const actor=new T.Object3D();actor.position.set(q.x,q.y,q.z);actor.rotation.y=q.a;m.g.parent.add(actor);actor.updateMatrixWorld(true)
    const e={q,actor,name:'Jõuluturu külastaja',down:false,at:0,fallen:null};e.hit=(kind,from)=>hit(m,e,kind,from)
    locals.add(e);stand(actor);return e
  })
  on={m,list}
}
function close(){for(const e of on.list){rise(on.m,e);locals.delete(e);e.actor.removeFromParent()}on=null}
const inScene=o=>{while(o.parent)o=o.parent;return !!o.isScene}
onFrame(505,()=>{
  if(!built.size)return seldom // the tile it stands on wakes it
  let m=null
  for(const o of built){if(!inScene(o.g))built.delete(o);else m=o}
  if(on&&(on.m!==m||w.game||p.room!=='city'||Math.hypot(p.x-square.x,p.z-square.z)>near+15))close()
  if(!m)return
  const t=net.now()/1000
  shared.level.value=marketLight(1-daylightAt(G.minutes));shared.time.value=t%4096;shared.turn.value=t%round/round*2*Math.PI
  if(!on&&!w.game&&p.room==='city'&&Math.hypot(p.x-square.x,p.z-square.z)<near)open(m)
  if(on)for(const e of on.list)if(e.down&&net.now()-e.at>downFor)rise(m,e)
},{turn:true})
testApi({marketFolk:{get people(){return on?on.list.map(e=>({x:e.q.x,z:e.q.z,down:e.down})):[]},hit:(k,kind='shot')=>on?.list[k].hit(kind,{x:p.x,z:p.z}),shared}})
