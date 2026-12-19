// B886: insuring the shops of a street (insure-rules.js, server/insure.mjs). Inside a shop from the map the room's
// line tells whether it is insured and by whom, and K offers its owner insurance or renews yours; the phone's
// Kindlustus lists your shops, your streets, what they pay a city day and the last payments. The server keeps
// everything and pays the premiums; this only asks and draws.
import {extras} from './places.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onSetup,onKey,testApi,p,net,phoneApp} from './game.js'

const tag=(t,cls,text)=>{const e=document.createElement(t);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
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
  if(here.holder==='you')return '🛡️ Sinu kindlustus · veel '+here.days+' linnapäeva · K pikenda'
  if(here.holder==='other')return '🛡️ Kindlustab teine mängija'
  if(here.asked)return 'Omanik ütles täna ei · proovi homme'
  return 'K paku omanikule kindlustust · €'+here.premium+' linnapäevas · '+here.street
}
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
  box.textContent=''
  if(!view){box.append(tag('p','','Laen…'));return}
  box.append(tag('h3','','Kindlustus · €'+view.perDay+' linnapäevas'))
  if(!view.mine.length)box.append(tag('p','','Sul pole veel ühtegi kindlustatud poodi. Mine kaardil mõnda poodi ja paku K-ga omanikule kindlustust. Kui kindlustad tänava kõik poed (vähemalt 3), on tänav sinu ja maksed kasvavad poole võrra.'))
  for(const s of view.streets)box.append(tag('p','',(s.owned?'🏠 Sinu tänav: ':'')+s.street+' · '+s.have+'/'+s.total+' poodi'))
  const list=tag('ul')
  for(const o of view.mine)list.append(tag('li','',o.name+' · '+o.street+' · €'+o.premium+' · veel '+o.days+' päeva'))
  box.append(list)
  box.append(tag('small','',view.mine.length+'/'+view.most+' poodi · leping kehtib 16 linnapäeva, poes K pikendab'))
  if(view.log.length){box.append(tag('h3','','Laekumised'));const l=tag('ul');for(const o of view.log)l.append(tag('li','',clock(o.at)+' · +€'+o.sum+' ('+o.n+' poepäeva)'));box.append(l)}
}
onSetup(()=>{
  const b=tag('button','','🛡️ Kindlustus');b.dataset.app='insure';b.setAttribute('aria-pressed','false');b.title='Kindlustus'
  document.getElementById('phoneApps').append(b)
  box=tag('div','app');box.id='insureApp';box.lang='et';box.hidden=true
  document.getElementById('contacts').before(box)
  phoneApp.addApp('insure',{title:'Kindlustus',el:box,show:on=>{if(on){phoneApp.mark('insure',0);draw();net.send({insure:{view:true}})}}})
  net.onInsure=got
})
testApi({insure:{get here(){return here},get view(){return view},said:()=>[...said],line,app:()=>box?.textContent||'',
  current:()=>current()?.id??null,
  offer:(test=false)=>current()&&net.send({insure:{offer:current().id,...test&&{test:true}}}),age:days=>net.send({insure:{test:{days}}}),
  ask:()=>net.send({insure:{view:true}})}})
