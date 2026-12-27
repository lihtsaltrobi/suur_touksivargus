// B941: the towns' character (town-lore-rules.js) in the game: passers-by in one of the ten towns now and then say a
// line of theirs in a bubble near the player, and the phone's 📍 Linnad shows each town's best-known places and what to
// do there. The line under the town's name on arrival is areas.js areaBanner's.
import {lore,towns,townOf,say,lineFor} from './town-lore-rules.js'
import {labelsAt} from './areas.js'
import {bubble} from './valka.js'
import {el,mount,icon,lead,note} from './phone-ui.js'
import {onFrame,onSetup,testApi,p,net,town,phoneApp,seldom,inTime} from './game.js'

const said=[]
let next=0,n=0,box=null
// The town the player stands in, by the tile's areas.
export function here(){const t=town.current?.(p.x,p.z);return t?.areas?townOf(labelsAt(t.areas,p.x,p.z)):null}
onFrame(346,()=>{
  const now=net.now()/1000
  if(p.room!=='city'||p.ride)return seldom
  if(now<next)return inTime(next-now)
  next=now+2
  const name=here()
  if(!name)return
  // The nearest walker within reach who walks on calmly.
  let best=null,d=say.reach
  for(const t of town.tiles.values())for(const o of t.walkers||[]){
    if(!o.actor?.visible||o.fright||o.talking||o.actor.userData.unseen)continue
    const e=Math.hypot(o.actor.position.x-p.x,o.actor.position.z-p.z);if(e<d){d=e;best=o}
  }
  if(!best)return
  const text=lineFor(name,n)
  if(bubble(best.actor,text)){n++;next=now+say.every;said.push({town:name,text});if(said.length>20)said.shift()}
})
function draw(){
  box.replaceChildren(note('Eesti kümme suuremat linna: mis neist teada on ja mida seal teha.'),...towns.map(name=>{
    const l=lore[name],d=el('details','ph-more',el('summary','',lead('towns'),el('span','ph-main',el('b','',name),el('small','',l.feel)),icon('next')),
      el('ul','',...l.places.map(s=>el('li','',s))),note('Mida teha: '+l.doing.join(', ')+'.'))
    d.open=name===here();return d
  }))
}
onSetup(()=>{
  ({box}=mount('towns','Linnad'))
  phoneApp.addApp('towns',{title:'Linnad',el:box,show:on=>{if(on)draw()}})
})
testApi({townLore:{here,said:()=>[...said],open:()=>phoneApp.open&&phoneApp.app==='towns'}})
