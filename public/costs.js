// B2254: Kulud, the phone's app of what one's things cost (server/costs.mjs, costs-rules.js): the sum of a day played, each thing with its cost and
// its condition, a repair for the price that is shown, the last bills, and beside them what else runs: the tax, a loan, the rents of one's firms.
import {dayText,euro,costName,stateOf,laidUp} from './costs-rules.js'
import {keep,taxOf} from './tax-rules.js'
import {byCard,payLabel,setPayWay} from './pay-rules.js'
import {toast} from './hud.js'
import {mount,card,figure,facts,heading,note,list,row,chip,empty,button,actions,keyed,redraw,sheet} from './phone-ui.js'
import {onSetup,net,phoneApp,stats} from './game.js'
import {costs} from './costs-state.js'

let box,view=null,mending=null
const whole=n=>'€'+Math.round(n).toLocaleString('et-EE').replace(/\s/g,' ')
const ask=o=>net.send({kulud:o})
const day=t=>{const d=new Date(t);return d.getDate()+'.'+(d.getMonth()+1)+'.'}
const sum=()=>view.day.home+view.day.car
const icons={home:'uksematt',car:'autod',heli:'heli',boat:'boat',yacht:'boat'}
function told(key){
  try{const s=JSON.parse(localStorage.getItem('kulud-told')||'[]');if(s.includes(key))return true;s.push(key);localStorage.setItem('kulud-told',JSON.stringify(s.slice(-10)))}catch{}
  return false
}
// Said once in this browser: that it is coming, and that it has begun; not under the screen of the start, where nobody sees it.
let later=0
function notice(){
  if(!view||!view.things.some(o=>o.cents>0))return
  if(!document.querySelector('#loading')?.hidden){clearTimeout(later);later=setTimeout(notice,4000);return}
  if(!view.on){if(!told('soon:'+view.from))toast('Alates '+day(view.from)+' on kodudel ja sõidukitel püsikulud · sinul '+euro(sum())+' mängupäevas · äpp Kulud')}
  else if(!told('on:'+view.from))toast('Kodudel ja sõidukitel on nüüd püsikulud · sinul '+euro(sum())+' mängupäevas · äpp Kulud')
}
const pays=price=>byCard()&&(stats.card?.left()||0)>=price||undefined
function mend(id,price){ask({mend:{id,price,card:pays(price)}})}
function thing(o){
  const good=stateOf(o.wear),cost=o.let?'Kommunaalkulud maksab üürnik':o.cents?costName(o.kind)+' '+euro(o.cents):'Kulusid ei ole'
  const value=o.mend?keyed(button('Remont '+whole(o.mend),()=>{mending=o.id;draw()},'sm'),'mend-'+o.id):o.kind==='home'?null:chip('Korras','good')
  return row({lead:icons[o.kind]||'autod',title:o.name,sub:cost+(o.mend?' · seisukord '+good+' %':'')+(o.kind!=='car'&&o.kind!=='home'&&laidUp(o.wear)&&o.wear<3?' · ootab remonti':''),value})
}
function repair(){
  const o=view.things.find(o=>o.id===mending&&o.mend);if(!o){mending=null;return []}
  const shut=()=>{mending=null;draw()}
  return sheet('Remont · '+o.name,shut,facts(['Seisukord',stateOf(o.wear)+' %'],['Hind',whole(o.mend)],['Makseviis',payLabel()]),
    note(o.kind==='car'?'Mehaanik tuleb auto juurde ja see on jälle nagu uus. Teise mängija töökojas Koplis võib sama töö odavam olla.':'Mehaanik teeb selle sinna, kus see seisab.'),
    actions(keyed(button('Paranda · '+whole(o.mend),()=>{mending=null;mend(o.id,o.mend);draw()},'go'),'mend-yes'),keyed(button(byCard()?'Maksan sularahas':'Maksan kaardiga',()=>{setPayWay(byCard()?'cash':'card');draw()}),'mend-way')))
}
function draw(){
  if(!box||box.hidden)return
  if(!view)return redraw(box,empty('kulud','Loen kokku…'))
  const v=view,also=v.also,own=v.things,firms=also.firms||[]
  const head=[card(figure('Sinu asjad mängupäevas',euro(sum()),dayText+(v.on&&own.length?' Järgmine arve '+Math.ceil(v.left/6e4)+' minuti pärast.':''))),
    v.on?'':card(heading('Kulud algavad','alates '+day(v.from)),note('Enne seda ei võeta midagi, ka uute asjade eest. Siin näed juba, mis need maksma hakkavad.')),
    own.length?list(...own.map(thing)):empty('kulud','Sul ei ole midagi, mis maksaks','Iga kodu ja sõiduki juures seisab enne ostu, mida selle pidamine maksab.')]
  const rest=[['Tulumaks sel nädalal',whole(taxOf(also.tax?.running||0))],also.tax?.owed>0&&['Maksta e-Laksis',whole(also.tax.owed)],also.loan>0&&['Laen pangas',whole(also.loan)],
    ...firms.map(f=>['Rent · '+f.name,euro(f.cents)+' ööpäevas']),['Müügitasud','kodu portaalis 8 %, aktsiad 0,5 %']]
  const more=[card(heading('Muud kulud'),facts(...rest),note((firms.length?'Ettevõtte rent ja palgad lähevad ettevõtte kassast. ':'')+'Tulumaksu loeb ja võtab ainult e-Laks: siin seda teist korda ei ole.')),
    v.log.length?card(heading('Viimased arved'),facts(...v.log.map(b=>[day(b.at)+' '+new Date(b.at).toLocaleTimeString('et-EE',{hour:'2-digit',minute:'2-digit'}),[b.home&&'kodu '+whole(b.home),b.car&&'sõidukid '+whole(b.car),b.missed&&'hoolduseta '+b.missed].filter(Boolean).join(' · ')]))):'',
    card(heading('Kuidas see käib'),note('Arve tuleb ainult mängitud aja eest. Kui oled ära, ei kasva midagi ja midagi ei lähe kaotsi.'),
      note('Raha võetakse kontolt, siis taskust. Viimased '+whole(keep)+' jäävad alati alles ja võlgu ei jää sa kunagi.'),
      note('Kui hoolduseks raha ei jätku, asi kulub: auto on aeglasem, kopter ja laev ootavad remonti. Hooldus on odavam kui remont. Oma mõlgid jäävad autole, kuni need parandad.'))]
  redraw(box,...head,...more,...mending?repair():[])
}
function got(m){
  if(m.things)view=m
  if(m.error)toast(m.error)
  if(m.mended)toast('Parandatud · −'+whole(m.paid))
  const b=m.bill
  if(b?.missed)toast('Raha ei jätkunud: '+b.missed+(b.missed===1?' asi jäi':' asja jäid')+' hoolduseta · äpp Kulud')
  else if(b&&b.home+b.car>=5)toast('Püsikulud · −'+whole(b.home+b.car))
  notice();draw()
}
Object.assign(costs,{on:()=>!!view&&net.now()>=view.from,owns:id=>!!view?.things.some(o=>o.id===id),mend})
onSetup(()=>{
  ({box}=mount('kulud','Kulud'))
  phoneApp.addApp('kulud',{title:'Kulud',el:box,show:on=>{if(on){mending=null;draw();ask({view:true})}}})
  net.onCosts=got
  // Once after the start: the notice, and what the prompt at a wreck of one's own needs.
  setTimeout(()=>{if(net.online)ask({view:true})},12000)
})
