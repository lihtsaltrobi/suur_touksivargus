// B1439. Resolve only on E or a HUD update. One local action needs no menu.
// Shortcuts still follow the ordinary key hooks, including their eligibility checks.
import {pad} from './rumble.js'
import {padRows} from './pad-rules.js'
import {offers} from './pad-extras.js'
import {G,w,p,stats,jobs,ui,phoneApp,touch,onSetup,fares,help,copter,cab,down,runKey,onKey,onFrame,seldom} from './game.js'
import {releaseMouse} from './pointer.js'
import {getOut} from './dismount.js'
import {cabin} from './buswalk-rules.js'
import {canHurry} from './busride-rules.js'

export function choices({action:a,bus,standing,ride,taxi,fare,snack,parcel,air,pet}){
  const rows=[]
  const add=(code,label)=>rows.push({code,label})
  if(bus){
    // sole: what is right in front of you, such as the coffee machine of a coach (B1408), goes without the menu.
    if(standing&&(a?.label==='Istu'||a?.sole))return [{code:'local',label:a.label}]
    if(canHurry(bus)){
      add('KeyK',bus.dest==null?'Kiirkeri peatusse…':'Kiirkeri · '+(bus.r.names?.[bus.dest]||'sihtpeatus'))
      add('KeyT','Vali sihtpeatus')
    }
    if(cabin(bus.body))add('KeyG',standing?'Istu':'Tõuse püsti')
    if(bus.kind===8&&!standing)add('KeyC','Vaheta vaadet')
    if(a)add('local',bus.wait>0?'Välju siin':bus.off?'Jää peale':'Välju järgmises peatuses')
    return rows
  }
  if(a?.key==='U'&&ride){
    add('exit','Välju sõidukist')
    add('local',!a.label||/^Turbo/.test(a.label)?'Paigalda turbo · €75':a.label.replace(/ · E välju$/,'')) // B2074: a garage's gate asks U too
  }else if(a)add('local',taxi?'Välju taksost':a.label)
  if(taxi)add('KeyL',fare?'Lõpeta taksotöö':'Alusta taksotööd')
  if(snack)add('KeyF','Võta amps või lonks')
  if(parcel)add('KeyJ',parcel)
  if(air)add('KeyY','Kutsu päästekopter')
  if(!a&&!ride&&!parcel&&!snack){
    if(parcel===null)add('KeyJ','Alusta kulleritööd')
    else if(parcel===false)add('cancel','Katkesta kulleritöö')
    if(pet)add('Digit7',pet)
    add('KeyM','Ava kaart')
    add('KeyO','Ava telefon')
    add('Digit8','Vaata kiikriga')
    add('KeyP','Vaheta rahurežiimi')
    add('KeyI','Vaata näitajaid')
  }
  return rows
}
// B2014: a mission's own tram has no choices of its own.
const riding=()=>G.passenger?.r.special?null:G.passenger
function current(){
  if(w.game||G.rescue||G.heli||G.boat||G.wheel||G.bino||cab.riding||copter.flying||p.seat||down())return []
  if(G.action?.key==='K')return [] // B2161: its own key's hint: K waits for the train (rail-wait.js), E has nothing to do there
  const foot=!p.ride&&!p.carry&&!p.swimming
  return choices({action:G.action,bus:riding(),standing:p.stand,ride:p.ride,
    taxi:p.cab&&p.ride==='Car'&&p.wear!==3,fare:fares.phase,
    snack:foot&&stats.snack,parcel:jobs.action,air:foot&&help.ready,pet:w.petAction?.()})
}
// B1574: the general street list alone shows no hint on a phone either; it is ☰ → Tegevused there.
// B1972: with food in hand E still does what is in front of one; a bite has its own key and ☰ → Tegevused.
export const plain=rows=>rows.length===2&&rows[0].code==='local'&&rows[1].code==='KeyF'?rows.slice(0,1):rows
// B2140: with the phone in the hand a hint beside it stands for what E (X) does then: a hint of the whole ride (getting out)
// is no such thing, and while writing every letter is the phone's.
const fields=new Set(['INPUT','TEXTAREA','SELECT'])
const phoning=()=>!!phoneApp?.open&&!touch?.on
const beside=()=>!briefHint()&&!fields.has(document.activeElement?.tagName)
export function actionHint(){
  if(phoning()&&!beside())return null
  const rows=plain(current())
  if(!G.action&&!riding()&&rows.length>1&&!jobs.action&&!stats.snack)return null
  if(rows.length>1)return ['E',G.passenger?'Sõiduvalikud':p.ride?'Sõiduki tegevused':'Tegevused']
  if(rows.length===1)return ['E',rows[0].label,rows[0].code==='local'&&!!G.action?.held]
  return G.action?[G.action.key,G.action.label,!!G.action.held]:null
}
// B1759: a hint that stands there for the whole ride: getting out, or a passenger's choices.
export const briefHint=()=>!!G.action?.brief||!!riding()&&!G.action?.sole
// B2140: the street's general list alone, with no hint on the screen: □ (X) of a controller leaves it to ☰ and the wheel.
export const bare=()=>!w.game&&!actionHint()&&current().length>1
// B2140, one rule for every yellow hint beside the open phone: its key does it and the phone goes away. Gives the key to
// press, or false when nothing is offered: then the key is the phone's. The keyboard has only E here, the pad's □ is any.
function handy(gesture){
  const hint=phoning()?actionHint():null,key=hint?.[0]
  if(!hint||!/^[A-Z]$/.test(key)||key==='F'||gesture&&key!=='E')return false
  phoneApp.close(gesture);return 'Key'+key
}
onSetup(()=>{if(phoneApp)phoneApp.handy=handy})
const press=(type,code)=>document.body.dispatchEvent(new KeyboardEvent(type,{code,key:'',bubbles:true,cancelable:true}))
// What a row of the controller's list does: its key pressed and let go; held as long as it takes; or down till the next time.
export function act(row){
  if(row.run)row.run()
  else if(row.talk)press(G.voiceHeld?'keyup':'keydown',row.code) // B2140: turned on from the list, until it is turned off there (B2205: or stops by itself)
  else if(row.long){press('keydown',row.code);setTimeout(()=>press('keyup',row.code),700)}
  else if(row.code==='cancel'||row.code==='exit'||row.code==='local')perform(row.code)
  else{press('keydown',row.code);press('keyup',row.code)}
}
export const wheelRows=()=>[...current().filter(r=>r.code!=='local'&&r.code!=='KeyO'&&r.code!=='KeyM'),...padList()]
function perform(code){
  if(code==='local')return G.action?.fn()
  if(code==='cancel')return jobs.cancel()
  if(code==='exit')return getOut()
  runKey(new KeyboardEvent('keydown',{code}))
  G.keys.delete(code)
}
let menu,context
function valid(){
  return context.room===p.room&&!down()&&context.bus===G.passenger&&context.ride===p.ride&&context.id===G.rideId&&context.stop===G.passenger?.next&&context.wait===!!G.passenger?.wait
}
function open(rows){
  releaseMouse()
  if(!menu){
    menu=document.createElement('dialog');menu.id='actions';menu.lang='et'
    menu.setAttribute('aria-labelledby','actionTitle')
    menu.innerHTML='<h2 id="actionTitle"></h2><div></div><button class="close" aria-label="Sulge">×</button>'
    menu.querySelector('.close').onclick=()=>menu.close()
    menu.onkeydown=e=>{
      e.stopPropagation()
      const buttons=[...menu.querySelectorAll('div button')]
      if(e.code==='KeyE'){e.preventDefault();if(!e.repeat)e.target.closest('button')?.click()}
      if(e.code==='ArrowUp'||e.code==='ArrowDown'){
        e.preventDefault()
        const i=buttons.indexOf(document.activeElement)
        buttons[(i+(e.code==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus()
      }
    }
    document.body.append(menu)
  }
  context={room:p.room,bus:G.passenger,ride:p.ride,id:G.rideId,stop:G.passenger?.next,wait:!!G.passenger?.wait}
  menu.querySelector('h2').textContent=G.passenger?G.passenger.k.name+' '+G.passenger.r.ref:p.ride?'Sõiduki tegevused':'Tegevused'
  const box=menu.querySelector('div')
  box.replaceChildren()
  for(const row of rows){
    const {code,label}=row
    const button=document.createElement('button')
    button.textContent=label
    button.onclick=()=>{
      menu.close()
      // The bus may have left or arrived, or the player may have moved.
      if(valid()&&current().concat(gunRow(),rest()).some(r=>r.code===code&&r.label===label))perform(code)
      else if(valid()&&padList().some(r=>r.code===code&&r.label===label))act(row)
    }
    box.append(button)
  }
  menu.showModal()
  box.firstChild.focus()
}
// B1650: a phone shows no weapon button in a car or a seat with bare hands; the gun is drawn from this list.
const gunRow=()=>(p.ride||p.seat)&&w.fists&&!w.game&&!down()&&stats.owned.length?[{code:'Digit0',label:'Võta relv kätte'}]:[]
// B1982: with a controller, also what has no button on it; on a phone what modules mark so.
function padList(){
  if(down()||G.rescue)return []
  if(!pad.on)return touch?.on?offers.filter(o=>o.touch).map(o=>({code:o.code,label:o.label(),run:o.run})).filter(r=>r.label):[] // B2248
  const foot=pad.mode==='foot'&&!p.carry&&!p.swimming&&!p.seat,more=[]
  for(const o of offers){const label=o.label();if(label)more.push({code:o.code,label,run:o.run})}
  return padRows({mode:pad.mode,room:w.game?p.room:'',foot,ride:!!p.ride,fists:!!w.fists,drone:!!stats.drone,umbrella:G.umbrella||null,
    courier:foot&&jobs.action===null?'Alusta kulleritööd':'',cruise:!!G.cruise,talking:!!G.voiceHeld,more,listed:current().map(r=>r.code)})
}
// B1574: ☰ → Tegevused lists what can be done here, a single choice too, and never runs it unasked.
// B2272: and on a phone what had no room among its buttons.
const rest=()=>(touch?.more||[]).filter(b=>b.key).map(b=>({code:b.key,label:b.title||b.label}))
export function showActions(){
  const rows=[...current(),...gunRow(),...padList(),...rest()]
  if(!rows.length)return w.toast('Siin pole praegu midagi teha')
  open(rows)
}
onFrame(309,()=>{if(!menu?.open)return seldom;if(!valid())menu.close()})
onKey(33,e=>{
  if(e.code!=='KeyE')return
  const rows=plain(current())
  if(!rows.length)return
  e.preventDefault()
  if(rows.length===1)perform(rows[0].code)
  else open(rows)
  return true
})
