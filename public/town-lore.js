// B941: the towns' character (town-lore-rules.js) in the game: passers-by in one of the ten towns now and then say a
// line of theirs in a bubble near the player, and the phone's 📍 Linnad shows each town's best-known places and what to
// do there. The line under the town's name on arrival is areas.js areaBanner's.
import {lore,towns,townOf,say,lineFor} from './town-lore-rules.js'
import {labelsAt} from './areas.js'
import {bubble} from './valka.js'
import {onFrame,onSetup,testApi,p,net,town,phoneApp} from './game.js'

const said=[]
let next=0,n=0,box=null
const tag=(t,c='',text='')=>{const e=document.createElement(t);if(c)e.className=c;if(text)e.textContent=text;return e}
// The town the player stands in, by the tile's areas.
export function here(){const t=town.current?.(p.x,p.z);return t?.areas?townOf(labelsAt(t.areas,p.x,p.z)):null}
onFrame(346,()=>{
  const now=net.now()/1000
  if(p.room!=='city'||p.ride||now<next)return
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
  box.textContent=''
  box.append(tag('h3','','📍 Linnad'),tag('p','','Eesti kümme suuremat linna: mis neist teada on ja mida seal teha.'))
  for(const name of towns){
    const l=lore[name],d=tag('details');if(name===here())d.open=true
    d.append(tag('summary','',name+' · '+l.feel))
    const ul=tag('ul');for(const s of l.places)ul.append(tag('li','',s));d.append(ul)
    d.append(tag('small','','Mida teha: '+l.doing.join(', ')+'.'))
    box.append(d)
  }
}
onSetup(()=>{
  const b=tag('button','','📍 Linnad');b.dataset.app='towns';b.setAttribute('aria-pressed','false');b.title='Linnad'
  document.getElementById('phoneApps').append(b)
  box=tag('div','app');box.id='townsApp';box.lang='et';box.hidden=true
  document.getElementById('contacts').before(box)
  phoneApp.addApp('towns',{title:'Linnad',el:box,show:on=>{if(on)draw()}})
})
testApi({townLore:{here,said:()=>[...said],open:()=>phoneApp.open&&phoneApp.app==='towns'}})
