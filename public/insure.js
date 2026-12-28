// B886: insuring the shops of a street (insure-rules.js, server/insure.mjs). Inside a shop from the map the room's
// line tells whether it is insured and by whom, and K offers its owner insurance or renews yours; the phone's
// Kindlustus lists your shops, your streets, what they pay a city day and the last payments. The server keeps
// everything and pays the premiums; this only asks and draws.
import {onWheel} from './rumble.js'
import {offer} from './pad-extras.js'
import {extras} from './places.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {el,mount,card,heading,figure,note,chip,row,list,bar,empty} from './phone-ui.js'
import {G,onSetup,onKey,testApi,p,net,phoneApp} from './game.js'

let box=null,here=null,view=null,said=[],looked=null,lookedAt=0
const known=new Map() // id -> the shop place whose room is built (its own room or one behind its door in the city)
const open=()=>phoneApp.open&&phoneApp.app==='insure'
const say=t=>{said.push(t);if(said.length>20)said.shift();toast(t)}
// The shop the player is in now: a room built behind its door in the city (interiors.js), or its own room.
const current=()=>G.indoor?.where==='room'?known.get(String(G.indoor.place?.id))||null:known.get(String(p.room).replace(/^place-/,''))||null

// A shop's room asks the server about the shop and shows one line about it.
extras.push((w,place)=>{
  if(place.kind!=='pood')return null
  const id=String(place.id);known.set(id,place)
  return {tick:()=>current()===place?line():'',exit:()=>{known.delete(id);if(looked===id)looked=null}}
})
function line(){
  const shop=current()
  // Asked again when the shop changes, or when no answer came in two seconds.
  const now=performance.now()
  if(shop&&(looked!==String(shop.id)||!here&&now-lookedAt>2000)){looked=String(shop.id);lookedAt=now;here=null;net.send({insure:{look:shop.id}})}
  if(!shop||!here||String(here.id)!==String(shop.id)||!here.street)return ''
  if(here.holder==='you')return '🛡️ Sinu kindlustus · veel '+here.days+' linnapäeva · '+onWheel('K')+' pikenda'
  if(here.holder==='other')return '🛡️ Kindlustab teine mängija'
  if(here.asked)return 'Omanik ütles täna ei · proovi homme'
  return onWheel('K')+' paku omanikule kindlustust · €'+here.premium+' linnapäevas · '+here.street
}
offer('KeyK',()=>{const shop=current();return shop&&String(here?.id)===String(shop.id)&&here.street&&here.holder!=='other'&&!here.asked&&(here.holder==='you'?'Pikenda poe kindlustust':'Paku poele kindlustust')})
onKey(17,e=>{
  const shop=current()
  if(e.code!=='KeyK'||e.repeat||!shop||String(here?.id)!==String(shop.id)||!here.street||here.holder==='other')return false
  net.send({insure:{offer:shop.id}});return true
})

function got(m){
  if(m.here)here=m.here
  if(m.view)view=m.view
  if(m.error)say(m.error)
  else if(m.text){say(m.text);if(m.result==='yes'||m.result==='renewed')sound.ping()}
  // A payment means days have gone by: the shop's line asks again.
  if(m.paid){say('🛡️ Kindlustusmaksed laekusid: +€'+m.paid.sum);looked=null;if(!open())phoneApp.mark('insure',1)}
  if(open())draw()
}
const clock=at=>new Date(at).toLocaleTimeString('et',{hour:'2-digit',minute:'2-digit'})
function draw(){
  if(!box)return
  if(!view){box.replaceChildren(empty('insure','Laen…'));return}
  const out=[card(figure('Kindlustusmaksed','€'+view.perDay,'linnapäevas',chip(view.mine.length+'/'+view.most+' poodi')))]
  if(!view.mine.length)out.push(empty('shop','Sul pole veel ühtegi kindlustatud poodi','Mine kaardil mõnda poodi ja paku omanikule kindlustust ('+onWheel('K')+'). Kui kindlustad tänava kõik poed (vähemalt 3), on tänav sinu ja maksed kasvavad poole võrra.'))
  if(view.streets.length)out.push(heading('Tänavad'),...view.streets.map(s=>card(row({title:s.street,sub:s.have+'/'+s.total+' poodi',value:s.owned&&chip('Sinu tänav','good')||null}),bar(s.have/s.total))))
  if(view.mine.length)out.push(heading('Poed'),list(...view.mine.map(o=>row({lead:'shop',title:o.name,sub:o.street,value:'€'+o.premium,under:'veel '+o.days+' p'}))))
  if(view.log.length)out.push(heading('Laekumised'),list(...view.log.map(o=>row({lead:'in',title:o.n+' poepäeva',sub:clock(o.at),value:el('b','ph-good','+€'+o.sum)}))))
  out.push(note('Leping kehtib 16 linnapäeva, poes '+onWheel('K')+' pikendab.'))
  box.replaceChildren(...out)
}
onSetup(()=>{
  ({box}=mount('insure','Kindlustus'))
  phoneApp.addApp('insure',{title:'Kindlustus',el:box,show:on=>{if(on){phoneApp.mark('insure',0);draw();net.send({insure:{view:true}})}}})
  net.onInsure=got
})
testApi({insure:{get here(){return here},get view(){return view},said:()=>[...said],line,app:()=>box?.textContent||'',
  current:()=>current()?.id??null,
  offer:(test=false)=>current()&&net.send({insure:{offer:current().id,...test&&{test:true}}}),age:days=>net.send({insure:{test:{days}}}),
  ask:()=>net.send({insure:{view:true}})}})
