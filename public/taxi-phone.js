// B1460: the phone's Takso app: order the taxi to an address. Type a street with or without a house number,
// or a town or a place; the server's index (address-search.js) answers with a short list, a pick becomes the
// destination (trip.js) and the taxi's pin, and the button orders it. K in the taxi fast-forwards like the coach.
import {toast} from './hud.js'
import {distanceText} from './trip-rules.js'
import {G,w,p,town,net,cab,floor,phoneApp,onSetup,onUi,onKey,testApi} from './game.js'

const $=id=>document.getElementById(id)
const tag=(t,cls,text)=>{const e=document.createElement(t);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
const icons={town:'🏙',house:'🏠',street:'🛣',place:'📍'}
let input,list,info,button,chosen=null,asked=0,timer=0,found=[],lastSet=0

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
  list.replaceChildren(...o.map(s=>{
    const b=tag('button');b.type='button'
    b.append(tag('i','',icons[s.kind]),tag('b','',s.name),tag('small','',[s.town,distanceText(Math.hypot(s.x-p.x,s.z-p.z)),s.note].filter(Boolean).join(' · ')))
    b.onclick=()=>pick(s);return b
  }))
  if(!o.length&&input.value.trim().length>=2)list.append(tag('li','sys','Ei leidnud · proovi tänavat, linna või kohta'))
}
// The pick is the way's destination on both maps and the taxi's pin.
function pick(s){
  if(cab.phase)return say('Takso on juba tellitud')
  chosen={...s,label:s.name+(s.town?', '+s.town:'')}
  w.trip?.load()
  w.trip?.choose({kind:s.kind==='town'?'town':'place',name:s.name,x:s.x,z:s.z})
  input.value='';show([]);draw()
}
const say=t=>{info.textContent=t}
function draw(){
  const pin=cab.pin,mine=chosen&&pin&&Math.hypot(pin.x-chosen.x,pin.z-chosen.z)<1
  if(!mine&&!cab.phase)chosen=null
  // The country's roads arrive after the pick: ask again for the price.
  if(mine&&!cab.phase&&/^Looking up/.test(cab.why)&&performance.now()-lastSet>1000){lastSet=performance.now();cab.set(pin.x,pin.z)}
  const d=pin&&Math.hypot(pin.x-p.x,pin.z-p.z)
  say(cab.riding?'Sõidad: '+(chosen?.label||'sihtkohta')+' · K kiirkerib kohale':cab.phase==='wait'?'Takso ootab sind · E istu sisse':cab.phase?'Takso on teel':
    !mine?'Kirjuta aadress, linn või koht':cab.why?chosen.label+' · '+cab.why:chosen.label+' · '+distanceText(d)+' · €'+cab.quote+(chosen.note?' · '+chosen.note:'')+(d>5000?' · K kiirkerib kohale':''))
  button.textContent=cab.phase?'Tühista takso':'Telli takso'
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
  const nav=$('phoneApps'),b=tag('button','','🚕 Takso')
  b.dataset.app='taxi';b.setAttribute('aria-pressed','false');b.title='Takso';nav.append(b)
  const box=tag('div','app');box.id='taxiApp';box.lang='et';box.hidden=true
  input=tag('input');input.type='search';input.placeholder='Tänav ja maja, linn või koht';input.maxLength=60;input.autocomplete='off'
  input.setAttribute('aria-label','Takso sihtkoht')
  list=tag('ol');info=tag('p','info');info.setAttribute('aria-live','polite')
  button=tag('button','go','Telli takso');button.type='button';button.onclick=order
  input.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>search(input.value),180)}
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(timer);search(input.value).then(o=>o[0]&&pick(o[0]))}}
  box.append(input,list,info,button,tag('small','note','Hind sõidu pikkuse järgi · pikal sõidul K kiirkerib kohale · ka kaardilt (M) saab nööpnõela panna'))
  $('contacts').before(box)
  phoneApp.addApp('taxi',{title:'Takso',el:box,show:on=>{if(on){w.trip?.load();draw();input.focus()}}})
})
onUi(312,()=>{if(phoneApp.open&&phoneApp.app==='taxi')draw()})
// Before the bus (45) and the kick (170).
onKey(44.5,e=>{if(e.code==='KeyK'&&cab.riding){hurry();return true}})
testApi({taxiPhone:{search,pick,order,hurry,get found(){return found},get info(){return info.textContent}}})
