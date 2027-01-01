// B886: insuring the shops of a street (insure-rules.js, server/insure.mjs). Inside a shop from the map the room's
// line tells whether it is insured and by whom, and K offers its owner insurance or renews yours; the phone's
// Kindlustus lists your shops, your streets, what they pay a city day and the last payments; a shop that has stopped paying (B2248) stands
// first there and on the map until you have been in it. The server keeps
// everything and pays the premiums; this only asks and draws.
import {glyph,onWheel} from './rumble.js'
import {offer} from './pad-extras.js'
import {extras} from './places.js'
import {toast,mapMarks} from './hud.js'
import {active as scene} from './cutscene.js'
import {insure,terms,risk,euros} from './insure-rules.js'
import * as sound from './sound.js'
import {el,mount,button,actions,card,heading,figure,note,chip,row,list,bar,empty} from './phone-ui.js'
import {G,onFrame,onSetup,onKey,testApi,p,w as world,net,phoneApp} from './game.js'

const touch=()=>document.body.classList.contains('touch')
const cents=v=>euros(Math.round(v*100)),marks=new Map() // marks: id -> the map's mark of a shop that has stopped paying
let told=false,box=null,here=null,view=null,said=[],looked=null,lookedAt=0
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
const waits='Räägi poe omanikuga, ta ei maksa kindlustust'
function line(){
  const shop=current()
  // Asked again when the shop changes, or when no answer came in two seconds.
  const now=performance.now()
  if(shop&&(looked!==String(shop.id)||!here&&now-lookedAt>2000)){looked=String(shop.id);lookedAt=now;here=null;net.send({insure:{look:shop.id}})}
  if(!shop||!here||String(here.id)!==String(shop.id)||!here.street)return ''
  if(here.stop)return waits
  if(here.holder==='you')return '🛡️ Sinu kindlustus · veel '+here.days+' linnapäeva · '+onWheel('K')+' pikenda'
  if(here.holder==='other')return '🛡️ Kindlustab teine mängija'
  if(here.asked)return 'Omanik ütles täna ei · proovi homme'
  return onWheel('K')+' paku omanikule kindlustust · saad '+cents(here.premium)+' linnapäevas juurde · '+here.street
}
offer('KeyK',()=>{const shop=current();return shop&&String(here?.id)===String(shop.id)&&here.street&&here.holder!=='other'&&!here.asked&&(here.stop?'Räägi poe omanikuga':here.holder==='you'?'Pikenda poe kindlustust':'Paku poele kindlustust')},null,true)
onKey(17,e=>{
  const shop=current()
  if(e.code!=='KeyK'||e.repeat||!shop||String(here?.id)!==String(shop.id)||!here.street||here.holder==='other')return false
  net.send({insure:{offer:shop.id}});return true
})

// B2248: while the owner does not pay, talking to them is the thing to do in the room, at the till too: the hint with E, on
// a phone the button by the thumb, and a line about nothing else. A witness's call still comes before the line.
const talks=()=>{const shop=current();return !!shop&&!!here?.stop&&String(here.id)===String(shop.id)}
onFrame(307,()=>{
  if(!talks())return
  world.prompt('E','Räägi omanikuga',()=>net.send({insure:{offer:here.id}}))
  if(world.game||G.goalId==='indoor'||!G.objective)G.goal('insure',waits)
})

function got(m){
  if(m.here)here=m.here
  if(m.view){view=m.view;pins()}
  if(m.error)say(m.error)
  else if(m.text){say(m.text);if(m.result==='yes'||m.result==='renewed'||m.result==='calmed')sound.ping()}
  // A payment means days have gone by: the shop's line asks again.
  if(m.paid){say('🛡️ Kindlustusmaksed laekusid: +€'+m.paid.sum);looked=null;if(!open())phoneApp.mark('insure',1)}
  // B2248: told once, when it happens; a mark on the phone and the map until the player has been there.
  if(m.stops){say('🛡️ '+(m.stops.length>1?m.stops.length+' poodi lõpetasid':m.stops[0]+' lõpetas')+' maksmise · käi kohal');looked=null;if(!open())phoneApp.mark('insure',1)}
  if(open())draw()
}
function pins(){
  const off=new Map(view.mine.filter(o=>o.stop).map(o=>[String(o.id),o]))
  for(const [id,m] of marks)if(!off.has(id)){const i=mapMarks.indexOf(m);if(i>=0)mapMarks.splice(i,1);marks.delete(id)}
  for(const [id,o] of off)if(!marks.has(id)){const m={x:o.x,z:o.z,color:0xffca28,icon:'!',label:o.name+' · omanik ei maksa'};marks.set(id,m);mapMarks.push(m)}
}
const dayAt=t=>new Date(t).toLocaleString('et-EE',{weekday:'short',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})
const clock=at=>new Date(at).toLocaleTimeString('et',{hour:'2-digit',minute:'2-digit'})
function draw(){
  if(!box)return
  if(!view){box.replaceChildren(empty('insure','Laen…'));return}
  const out=[card(figure('Kindlustusmaksed',cents(view.perDay),'linnapäevas',chip(view.mine.length+'/'+view.most+' poodi')))]
  const off=view.mine.filter(o=>o.stop),turn=view.turn||0,before=net.now()<turn
  if(before)out.push(card(heading('Tingimused muutuvad','alates '+dayAt(turn)),note(terms),note(risk),note('Enne seda tehtud lepingud maksavad oma lõpuni nagu praegu.')))
  if(off.length)out.push(heading('Ei maksa praegu'),...off.map(o=>card(row({lead:'shop',title:o.name,sub:o.street,value:chip('Seisab','bad')}),note('Mine poodi ja räägi omanikuga'+(touch()?'':' ('+glyph('E')+')')+'. Siis maksab ta jälle.'),
    actions(button('Juhata poodi',()=>{world.trip?.choose({kind:'place',name:o.name,x:o.x,z:o.z});toast('Kaardil: '+o.name)},'go','route')))))
  if(!view.mine.length)out.push(empty('shop','Sul pole veel ühtegi kindlustatud poodi','Mine kaardil mõnda poodi ja paku omanikule kindlustust ('+onWheel('K')+'). Kui kindlustad tänava kõik poed (vähemalt '+insure.least+'), on tänav sinu ja selle poed maksavad rohkem.',button('Ava kaart',()=>{phoneApp.close(false);document.getElementById('mapButton').click()},'go','route')))
  if(view.streets.length)out.push(heading('Tänavad'),...view.streets.map(s=>card(row({title:s.street,sub:s.have+'/'+s.total+' poodi',value:s.owned&&chip('Sinu tänav','good')||null}),bar(s.have/s.total))))
  if(view.mine.length)out.push(heading('Poed'),list(...view.mine.map(o=>row({lead:'shop',title:o.name,sub:o.street,value:o.stop?'€0':cents(o.premium),under:'veel '+o.days+' p'}))))
  if(view.log.length)out.push(heading('Laekumised'),list(...view.log.map(o=>row({lead:'in',title:o.n+' poepäeva',sub:clock(o.at),value:el('b','ph-good','+€'+o.sum)}))))
  out.push(card(heading('Kuidas see käib'),!before&&note(terms),!before&&note(risk),note('Leping kehtib '+insure.len+' linnapäeva. Pikendad poes: '+(touch()?'☰ → Tegevused':onWheel('K'))+'.')))
  box.replaceChildren(...out)
}
onSetup(()=>{
  ({box}=mount('insure','Kindlustus'))
  phoneApp.addApp('insure',{title:'Kindlustus',el:box,show:on=>{if(on){phoneApp.mark('insure',0);draw();net.send({insure:{view:true}})}}})
  net.onInsure=got
  // B2248: the shops that have stopped paying are on the map from the start, and new terms are told once to who has shops.
  setInterval(()=>{
    if(!p.name||!net.online)return
    if(!view){net.send({insure:{view:true}});return}
    if(!view.mine.length||net.now()>=(view.turn||0)||+localStorage.getItem('kindlustusTeade')===view.turn)return
    if(open()){localStorage.setItem('kindlustusTeade',view.turn);return}
    if(told||document.getElementById('loading')?.hidden===false||scene())return
    told=true;phoneApp.mark('insure',1);say('🛡️ Kindlustus: uued tingimused alates '+dayAt(view.turn))
  },5000)
})
testApi({insure:{get here(){return here},get view(){return view},said:()=>[...said],line,app:()=>box?.textContent||'',
  current:()=>current()?.id??null,
  offer:(test=false)=>current()&&net.send({insure:{offer:current().id,...test&&{test:true}}}),age:days=>net.send({insure:{test:{days}}}),
  ask:()=>net.send({insure:{view:true}})}})
