// B2135: e-Laks, the phone's app of Laksu- ja Molliamet (server/tax.mjs, public/tax-rules.js). This week's earnings so far, and a
// bill for each week that has ended: its declaration filled in with the real sum, handed in as it is or with a smaller one, then
// paid from the pocket or by card. The Amet's letters come as a notice once each (this browser remembers which).
import {taxOf,eur,weekName,bracketText,letters,keep,deadlineDays} from './tax-rules.js'
import {byCard,payLabel,setPayWay} from './pay-rules.js'
import {toast} from './hud.js'
import {mount,card,figure,facts,heading,note,list,row,empty,button,actions,inline,euros,redraw,segmented,total} from './phone-ui.js'
import {onSetup,net,phoneApp} from './game.js'
import {amet} from './tax-state.js'

let box,view=null,tab='now',busy=false,lie=null
// B2135 part 2: what the officers on the street (laks-officer.js) need: the latest view, a word when they were let in, and a way to ask.
export const tax={view:()=>view,visited:null,ask:o=>ask(o),open:()=>{if(!phoneApp.open)phoneApp.toggle();phoneApp.use('elaks')}}
amet.open=tax.open // B2135 part 3: the Amet's counters open it
const ask=o=>{busy=true;net.send({laks:o})}
const open=()=>!!box&&!box.hidden
const said={open:'Esitamata',filed:'Esitatud · tasumata',paid:'Tasutud',late:'Hilinenud',free:'Maksuvaba'}
const day=d=>{const [,m,dd]=d.split('-').map(Number);return dd+'.'+m+'.'}
function told(key){
  try{const s=JSON.parse(localStorage.getItem('elaks-told')||'[]');if(s.includes(key))return true;s.push(key);localStorage.setItem('elaks-told',JSON.stringify(s.slice(-40)))}catch{}
  return false
}
// The Amet's letters, each once: the welcome, a bill to hand in, a late one, a lie found out.
function letter(v){
  if(v.newcomer&&!told('welcome'))return toast(letters.welcome)
  const late=v.bills.find(b=>b.state==='late'&&b.left>0),due=v.bills.find(b=>b.state==='open')
  if(late&&!told('late:'+late.week))return toast(letters.late)
  if(due&&!told('open:'+due.week))toast(letters.open)
}
function bill(b){
  const sum=lie?.week===b.week?lie.n:b.income
  if(b.state==='open'){
    const field=euros('Deklareeritud tulu',sum,{min:'0',step:'1'})
    field.input.addEventListener('input',()=>{lie={week:b.week,n:Math.max(0,Math.floor(Number(field.input.value)||0))};draw()})
    return card(heading('Nädal '+weekName(b.week),'tähtaeg '+day(b.due)),
      facts(['Teenisid päriselt',eur(b.income)],['Deklareerid',eur(sum)]),
      inline(field.box),
      sum<b.income?note('Väiksem summa võib kontrollis välja tulla: siis maksad varjatud maksu ja trahvi peale.','bad'):note('Eeltäidetud sinu päris tuluga.'),
      total('Maks',eur(taxOf(Math.min(sum,b.income)))),
      actions(button('Esita',()=>{lie=null;ask({declare:{week:b.week,n:Math.min(sum,b.income)}})},'go')))
  }
  const pay=b.left>0&&(b.state==='filed'||b.state==='late')
  return card(heading('Nädal '+weekName(b.week),said[b.state]),
    facts(['Tulu',eur(b.income)],b.declared!=null&&b.declared!==b.income&&['Deklareeritud',eur(b.declared)],['Maks',eur(b.owed)],b.paid>0&&['Tasutud',eur(b.paid)],pay&&['Tähtaeg',day(b.due)]),
    b.caught&&note('Kontroll leidis suurema tulu: maksu sees on varjatud maks ja trahv.','bad'),
    pay&&total('Tasuda',eur(b.left)),
    pay&&actions(button('Maksa · '+payLabel(),()=>ask({pay:{week:b.week,card:byCard()||undefined}}),'go'),button(byCard()?'Maksan sularahas':'Maksan kaardiga',()=>{setPayWay(byCard()?'cash':'card');draw()})),
    b.state==='late'&&!b.plan&&b.left>0&&actions(button('Ajata · tähtaeg nädal hiljem',()=>ask({plan:{week:b.week}}))),
    b.state==='late'&&b.left>0&&note(b.plan?'Ajatatud tähtaeg on möödas: ametnikud tulevad.':'Tähtaeg on möödas: ametnikud otsivad sind linnast üles.','bad'))
}
function draw(){
  if(!box||!open())return
  if(!view){redraw(box,empty('elaks','Laen deklaratsioone…'));return}
  const v=view,due=v.bills.filter(b=>b.state!=='paid'&&b.state!=='free')
  const now=[card(figure('Selle nädala tulu',eur(v.running),'maks praeguse seisuga '+eur(v.newcomer?0:taxOf(v.running))),
      v.newcomer?note('Sinu esimene nädal on maksuvaba.'):note('Nädal lõpeb pühapäeval. Siis saad deklaratsiooni esitada ja sul on maksmiseks '+deadlineDays+' päeva.')),
    ...(due.length?due.map(bill):[empty('elaks','Kõik on tasutud','Laksu- ja Molliamet tänab väga viisakalt.')])]
  const past=v.bills.filter(b=>b.state==='paid'||b.state==='free')
  const more=[past.length?list(...past.map(b=>row({lead:'elaks',title:'Nädal '+weekName(b.week),sub:said[b.state]+(b.caught?' · kontrollitud':''),value:eur(b.owed)}))):empty('elaks','Varasemaid deklaratsioone pole'),
    card(heading('Maksumäärad nädalas'),facts(...bracketText().map(t=>t.split(': '))),note('Maks ei võta kunagi viimast raha: alles jääb vähemalt '+eur(keep)+'. Mängust eemal olles võlg ei kasva.'))]
  redraw(box,segmented([{id:'now',text:'Deklaratsioon'},{id:'past',text:'Ajalugu'}],tab,t=>{tab=t;draw()}),...(tab==='now'?now:more))
}
function got(m){
  busy=false
  if(m.error)toast(m.error)
  if(!m.bills)return
  view=m
  if(m.caught)toast(letters.caught)
  else if(m.filed)toast('Deklaratsioon on esitatud')
  if(m.paid)toast('Tasutud '+eur(m.paid)+' · aitäh')
  if(m.planned)toast('Maks on ajatatud · uus tähtaeg '+day(m.bills.find(b=>b.week===m.planned)?.due||''))
  if('visit' in m)tax.visited?.(m.visit)
  letter(m)
  draw()
}
onSetup(()=>{
  ({box}=mount('elaks','e-Laks'))
  phoneApp.addApp('elaks',{title:'e-Laks',el:box,show:on=>{if(on){draw();ask({view:true})}}})
  net.onLaks=got
  // The Amet looks now and then: a new week's bill, a deadline gone by.
  setTimeout(()=>{if(net.online)ask({view:true})},8000)
  setInterval(()=>{if(net.online&&!busy)ask({view:true})},300000)
})
