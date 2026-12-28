// B1460: the phone's Takso app: order the taxi to an address. Type a street with or without a house number,
// or a town or a place; the server's index (address-search.js) answers with a short list, a pick becomes the
// destination (trip.js) and the taxi's pin, and the button orders it. K in the taxi fast-forwards like the coach.
import {toast} from './hud.js'
import {seated} from './rumble.js'
import {straight,distanceText,farText} from './distance-rules.js'
import {el,icon,mount,button as make,label,input as entry,card,text,note,row,empty} from './phone-ui.js'
import {G,w,p,town,net,cab,floor,phoneApp,onSetup,onUi,onKey,testApi} from './game.js'

const $=id=>document.getElementById(id)
const icons={town:'city',house:'house',street:'street',place:'towns'}
let input,list,info,button,hint,chosen=null,asked=0,timer=0,found=[],lastSet=0

// The typed text to the server; an answer to older text is dropped.
async function search(text){
  const n=++asked,q=text.trim()
  if(q.length<2){show([]);return []}
  try{
    const r=await fetch('/address?q='+encodeURIComponent(q)+'&x='+Math.round(p.x)+'&z='+Math.round(p.z))
    const o=r.ok?await r.json():[]
    if(n===asked)show(o)
    return o
  }catch{if(n===asked)say('Levi pole');return []}
}
function show(o){
  found=o
  list.replaceChildren(...o.map(s=>row({lead:icons[s.kind],title:s.name,sub:[s.town,s.note].filter(Boolean).join(' · '),value:farText(p,s),fn:()=>pick(s)})))
  if(!o.length&&input.value.trim().length>=2)list.append(empty('search','Ei leidnud','Proovi tänavat, linna või kohta.'))
  list.hidden=!list.firstChild
}
// The pick is the way's destination on both maps and the taxi's pin.
function pick(s){
  if(cab.phase)return say('Takso on juba tellitud')
  chosen={...s,label:s.name+(s.town?', '+s.town:'')}
  w.trip?.load()
  w.trip?.choose({kind:s.kind==='town'?'town':'place',name:s.name,x:s.x,z:s.z})
  lastSet=performance.now() // B1982: the way is being looked for already
  input.value='';show([]);draw()
}
const say=t=>{info.textContent=t}
function draw(){
  const pin=cab.pin,mine=chosen&&pin&&Math.hypot(pin.x-chosen.x,pin.z-chosen.z)<1
  if(!mine&&!cab.phase)chosen=null
  // The country's roads arrive after the pick: ask again for the price.
  if(mine&&!cab.phase&&/^Looking up/.test(cab.why)&&performance.now()-lastSet>1000){lastSet=performance.now();cab.set(pin.x,pin.z)}
  const d=pin&&straight(pin,p)
  say(seated(cab.riding?'Sõidad: '+(chosen?.label||'sihtkohta')+' · K kiirkerib kohale':cab.phase==='wait'?'Takso ootab sind · E istu sisse':cab.phase?'Takso on teel':
    !mine?'Kirjuta aadress, linn või koht':cab.why?chosen.label+' · '+cab.why:chosen.label+' · '+distanceText(d)+' · €'+cab.quote+(chosen.note?' · '+chosen.note:'')+(d>5000?' · K kiirkerib kohale':'')))
  label(button,cab.phase?'Tühista takso':'Telli takso')
  button.disabled=cab.riding||!cab.phase&&(!mine||!!cab.why)
}
function order(){
  const why=cab.order()
  if(why)return say(why==='Taxi cancelled'?'Takso tühistatud':why)
  phoneApp.close()
  toast('Takso tellitud · '+chosen.label+' · €'+cab.quote)
}
// B999-like: a short fade, then out at the destination; tiles there start loading at once.
function hurry(){
  const fade=$('busfade')
  if(!cab.riding||fade?.classList.contains('on'))return
  fade?.classList.add('on')
  setTimeout(()=>{
    const s=cab.skip()
    if(s&&!w.game){
      w.warp(s.x,s.z,s.a)
      town.update(p.x,p.z,net.now()/1000)
      p.y=floor(p.x,p.z)+.13
      G.grounded=true;G.wall=null;G.air=0;G.push=null;G.action=null
      net.update()
    }
    fade?.classList.remove('on')
  },320)
}
onSetup(()=>{
  const {box}=mount('taxi','Takso')
  input=entry({type:'search',placeholder:'Tänav ja maja, linn või koht',maxLength:60},'Takso sihtkoht')
  list=el('div','ph-list');list.hidden=true;info=text('');info.setAttribute('aria-live','polite')
  button=make('Telli takso',order,'go','taxi')
  input.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>search(input.value),180)}
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(timer);search(input.value).then(o=>o[0]&&pick(o[0]))}}
  box.append(el('div','ph-search',icon('search'),input),list,card(info,button),hint=note(''))
  phoneApp.addApp('taxi',{title:'Takso',el:box,show:on=>{if(on){hint.textContent=seated('Hind sõidu pikkuse järgi · pikal sõidul K kiirkerib kohale · ka kaardilt (M) saab nööpnõela panna');w.trip?.load();draw();input.focus()}}})
})
onUi(312,()=>{if(phoneApp.open&&phoneApp.app==='taxi')draw()})
// Before the bus (45) and the kick (170).
onKey(44.5,e=>{if(e.code==='KeyK'&&cab.riding){hurry();return true}})
testApi({taxiPhone:{search,pick,order,hurry,get found(){return found},get info(){return info.textContent}}})
