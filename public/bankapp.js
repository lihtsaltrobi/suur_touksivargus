// B1592: the phone's Pank. The account of the bank you chose (B902) with the interest so far and per hour, the
// term deposits (1, 6 or 24 real hours at 1.5, 2 or 3 times the rate) and the statement. Terms move money only
// inside the account, so the phone does them anywhere; cash in and out stays at a branch, so a robbery still
// takes what is in your pocket. The server keeps everything (server/money.mjs).
// B1596: a loan from the same bank (bank-rules.js offer, borrow, repay): the offer, taking it, the due countdown, the
// interest so far and paying back part or all; late, Võlakotkas OÜ comes (inkasso.js).
import {banks,bankOf,accrue,cap,terms,termPay,euro,offer,owe,lending,guestFee} from './bank-rules.js'
import {purse} from './purse.js'
import {toast} from './hud.js'
import {el,mount,button,euros,inline,segmented,card,heading,figure,facts,note,chip,row,list,bar,empty} from './phone-ui.js'
import {onSetup,net,phoneApp} from './game.js'

const words={in:'Sissemakse',out:'Väljamakse',fee:'Tasu',interest:'Intress',term:'Hoiusele',back:'Hoiuselt tagasi',move:'Panga vahetus',
  loan:'Laen',repay:'Laenu tagasimakse',debt:'Võlakotkas OÜ',bourse:'Börs',dividend:'Dividend'}
let box
const open=()=>phoneApp.open&&phoneApp.app==='bankapp'
const clock=()=>net?.now?net.now():Date.now() // the server's clock: the due time and the terms are its own
const read=()=>{const a=purse.account(),now=clock();a.loan&&=({...a.loan});accrue(a,now);owe(a,now);return a}
async function act(op){const r=await purse.bank(op);toast(r.text);draw()}
const when=t=>new Date(t).toLocaleString('et-EE',{weekday:'short',hour:'2-digit',minute:'2-digit'})
const pct=n=>String(+n.toFixed(2)).replace('.',',')+'%'
function left(ms){const m=Math.max(0,Math.ceil(ms/60000));return m>=60?Math.floor(m/60)+' h '+m%60+' min':m+' min'}
function draw(){
  if(!box||!open())return
  const a=read(),b=bankOf(a.bank),now=clock()
  if(!b){
    box.replaceChildren(empty('bankapp','Sul pole veel pangakontot','Ava konto sularahaautomaadis (E automaadi ees; lähima leiab suurelt kaardilt). Kontol olev raha jääb alles ka siis, kui sind röövitakse või nokauti lüüakse, ja teenib intressi ka siis, kui sa midagi ei tee.'),
      heading('Pangad'),list(...banks.map(o=>row({lead:'bankapp',title:o.name,sub:o.where,value:pct(o.rate),under:'tunnis'}))),note('Intress kuni '+euro(cap)+' pealt.'))
    return
  }
  const hourly=Math.min(a.balance,cap)*b.rate/100
  const top=card(figure(b.name,euro(a.balance)),
    facts(['Intress',pct(b.rate)+' tunnis · umbes '+euro(Math.round(hourly))],['Taskus sularaha',euro(purse.cash)]),
    note(`Intressi saab kuni ${euro(cap)} pealt, ka siis kui oled mängust ära (kuni 24 h). Sularaha sisse ja välja: oma panga automaat või ${b.where} kontor, teise panga automaat ${euro(guestFee)} kord.`))
  const l=a.loan
  let loan
  if(l){
    const late=now>=l.due,r=euros('Tagasimakse eurodes',Math.min(a.balance,l.owed))
    loan=card(figure('Võlgu',euro(l.owed),null,late?chip('Tähtaeg möödas','bad'):chip('Veel '+left(l.due-now),l.due-now<3600e3?'warn':'')),
      facts(['Laenatud',euro(l.n)],['Intress',pct(l.rate)+' tunnis · seni '+euro(l.int)],l.fee&&['Võlakotkas OÜ tasu',euro(l.fee)],l.paid+l.taken&&['Tagasi makstud',euro(l.paid+l.taken)],['Tähtaeg',when(l.due)]),
      late&&note(`Tähtaeg möödus ${left(now-l.due)} tagasi. Võlakotkas OÜ on asjaga tegelemas.`,'bad'),
      inline(r.box,button('Maksa tagasi',()=>act({repay:+r.input.value}),'go')),button('Maksa kõik · '+euro(l.owed),()=>act({repay:'all'})))
  }else{
    const most=offer(a,now),n=euros('Laenusumma eurodes',most)
    loan=card(figure(b.name+' pakub kuni',euro(most)),facts(['Intress',pct(b.lend)+' tunnis'],['Tagasi',lending.hours+' h jooksul']),
      inline(n.box,button('Võta laen',()=>act({borrow:+n.input.value}),'go')),
      note(`Esimene laen on kuni ${euro(lending.starter)}; õigel ajal makstud laenu järel kuni ${lending.times}× kontojääk või ${lending.weekTimes}× nädala teenistus (kuni ${euro(lending.most)}). Hilinejat külastab Võlakotkas OÜ.`))
  }
  const n=euros('Hoiuse summa eurodes',Math.min(a.balance,500))
  const deposits=(a.terms||[]).map((o,i)=>{
    const done=o.to<=now
    return card(row({title:euro(o.n)+' → '+euro(termPay(o)),sub:pct(o.rate)+' tunnis',value:done?chip('Valmis','good'):chip('Veel '+left(o.to-now))}),
      bar(done?1:(now-o.from)/(o.to-o.from)),button(done?'Võta kontole':'Katkesta (ilma intressita)',()=>act(done?{collect:true}:{unlock:i}),done?'go':''))
  })
  const fresh=card(heading('Uus hoius','vali tähtaeg'),n.box,
    segmented(terms.map(o=>({id:o.hours,text:o.hours+' h',sub:pct(b.rate*o.times)+'/h'})),null,h=>act({term:{n:+n.input.value,hours:h}}),{wrap:true,label:'Hoiuse tähtaeg'}))
  const rows=(a.log||[]).slice().reverse()
  const log=rows.length?list(...rows.map(e=>row({lead:e.n<0?'out':'in',title:words[e.k]||e.k,sub:when(e.t),value:el('b',e.n<0?'':'ph-good',(e.n<0?'−':'+')+euro(Math.abs(e.n)))}))):card(empty('clock','Tehinguid veel pole'))
  box.replaceChildren(top,heading('Laen'),loan,heading('Tähtajaline hoius'),...deposits,fresh,heading('Väljavõte'),log)
}
onSetup(()=>{
  ({box}=mount('bankapp','Pank','bankApp'))
  phoneApp.addApp('bankapp',{title:'Pank',el:box,show:on=>{if(on)draw()}})
  setInterval(()=>{if(open()&&!box.contains(document.activeElement))draw()},10000)
})
