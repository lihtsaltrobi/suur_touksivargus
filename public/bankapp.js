// B1592: the phone's Pank. The account of the bank you chose (B902) with the interest so far and per hour, the
// term deposits (1, 6 or 24 real hours at 1.5, 2 or 3 times the rate) and the statement. Terms move money only
// inside the account, so the phone does them anywhere; cash in and out stays at a branch, so a robbery still
// takes what is in your pocket. The server keeps everything (server/money.mjs).
// B1596: a loan from the same bank (bank-rules.js offer, borrow, repay): the offer, taking it, the due countdown, the
// interest so far and paying back part or all; late, Võlakotkas OÜ comes (inkasso.js).
// B2028: three pages: the account with the latest entries, the deposits, the loan. Each limit stands where it matters with
// how much of it is used, and whether a move is allowed is asked from the very rule the server runs (try_ below).
import {banks,bankOf,accrue,cap,lag,terms,ended,mostTerms,logSize,termPay,euro,offer,weekEarned,owe,lending,guestFee,lock,borrow,repay,withdrawable,moveFee} from './bank-rules.js'
import {purse} from './purse.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {el,mount,button,euros,inline,segmented,card,heading,figure,facts,note,chip,row,list,bar,empty,limit,total,keyed,redraw} from './phone-ui.js'
import {onSetup,net,phoneApp} from './game.js'

const words={in:'Sissemakse',out:'Väljamakse',fee:'Tasu',interest:'Intress',term:'Hoiusele',back:'Hoiuselt tagasi',move:'Panga vahetus',
  loan:'Laen',repay:'Laenu tagasimakse',debt:'Võlakotkas OÜ',bourse:'Börs',dividend:'Dividend',card:'Kaardimakse'}
const titles={account:'',terms:'Hoius',loan:'Laen',log:'Tehingud'}
const form={term:'',hours:6,borrow:'',repay:''} // what is being written, kept while the view is drawn again
let box,page='account'
const open=()=>phoneApp.open&&phoneApp.app==='bankapp'
const clock=()=>net?.now?net.now():Date.now() // the server's clock: the due time and the terms are its own
const read=()=>{const a=structuredClone(purse.account()),now=clock();accrue(a,now);owe(a,now);return a}
async function act(op){const r=await purse.bank(op);toast(r.text);if(r.ok){if(op.unlock!==undefined)localStorage.setItem('pankHoius',clock()+1000);form.term=form.borrow=form.repay=''}draw()}
// What the server's rule would say to this move now: run on a copy of the account.
const try_=(rule,a,...args)=>rule(structuredClone(a),...args,clock())
const when=t=>new Date(t).toLocaleString('et-EE',{weekday:'short',hour:'2-digit',minute:'2-digit'})
const pct=n=>String(+n.toFixed(2)).replace('.',',')+'%'
function left(ms){const m=Math.max(0,Math.ceil(ms/60000));return m>=60?Math.floor(m/60)+' h '+m%60+' min':m+' min'}
const go=p=>{page=p;box.scrollTop=0;draw();phoneApp.refresh()}
const most=b=>b.limit>=1e9?'piiranguta':euro(b.limit)
const feeText=(flat,share)=>[flat&&euro(flat),share&&pct(share)].filter(Boolean).join(' + ')||'tasuta'
const entries=(a,n)=>(a.log||[]).slice().reverse().slice(0,n).map(e=>row({lead:e.n<0?'out':'in',title:words[e.k]||e.k,sub:when(e.t),value:el('b',e.n<0?'':'ph-good',(e.n<0?'−':'+')+euro(Math.abs(e.n)))}))

function none(){
  return [empty('bankapp','Sul pole veel pangakontot','Ava konto sularahaautomaadis (E automaadi ees; lähima leiab suurelt kaardilt). Kontol olev raha jääb alles ka siis, kui sind röövitakse või nokauti lüüakse, ja teenib intressi ka siis, kui sa midagi ei tee.'),
    heading('Pangad','intress tunnis'),list(...banks.map(o=>row({lead:'bankapp',title:o.name,sub:o.where+' · korraga välja '+(o.limit>=1e9?'piiranguta':'kuni '+euro(o.limit)),value:pct(o.rate)}))),note('Intress kuni '+euro(cap)+' pealt.')]
}
function account(a,b,now){
  const got=(a.terms||[]).reduce((n,t)=>n+t.n,0),l=a.loan,rows=entries(a,3)
  const top=card(figure(b.name,euro(a.balance)),facts(['Sularaha taskus',euro(purse.cash)],['Intress tunnis','umbes '+euro(Math.round(Math.min(a.balance,cap)*b.rate/100))]),
    limit('Intressi saab kuni',Math.min(a.balance,cap),cap,{fmt:euro,sub:pct(b.rate)+' tunnis, eemal olles kuni '+lag+' h eest.'}))
  top.classList.add('account')
  return [top,heading('Viimased tehingud'),rows.length?list(...rows,keyed(row({lead:'clock',title:'Kõik tehingud',value:Math.min(logSize,a.log.length),fn:()=>go('log')}),'log')):card(empty('clock','Tehinguid veel pole')),
    list(keyed(row({lead:'clock',title:'Hoius',sub:a.terms.length+' / '+mostTerms+' kasutusel',value:euro(got),fn:()=>go('terms')}),'terms'),
      keyed(row({lead:'coin',title:'Laen',sub:l?now>=l.due?'Tähtaeg möödas':'Võlgu · veel '+left(l.due-now):'Saad laenata kuni',value:el('b',l&&now>=l.due?'ph-bad':'',euro(l?l.owed:offer(a,now))),fn:()=>go('loan')}),'loan')),
    heading('Sularaha automaadis'),card(facts(['Korraga välja kuni',most(b)],['Praegu saad välja',euro(withdrawable(a))],['Tasu välja võttes',feeText(...b.out)],['Tasu sisse pannes',feeText(0,b.fee)],['Teise panga automaat','+ '+euro(guestFee)+' kord'],
      ['Panga vahetus',l?'pärast laenu':b.move+'% jäägist · '+euro(moveFee(a))]),note(`Raha sisse ja välja: oma panga automaat või kontor (${b.where}).`))]
}
// The part of a form that follows what is written in it. check: the rule's answer; the button goes with it.
function follow(e,key,b,show){const f=()=>{form[key]=e.input.value;show(Math.floor(+e.input.value)||0,b)};e.input.oninput=f;keyed(e.input,key);keyed(b,key+'-go');f();return e.box}
function deposits(a,b,now){
  const e=euros('Hoiuse summa eurodes',form.term||Math.min(a.balance,500)),out=el('div','app-part'),k=terms.find(t=>t.hours===form.hours)
  const go=button('Tee hoius',()=>act({term:{n:Math.floor(+e.input.value),hours:form.hours}}),'go')
  const field=follow(e,'term',go,n=>{
    const r=try_(lock,a,n,form.hours)
    go.disabled=!r.ok
    out.replaceChildren(limit('Ühe hoiuse ülempiir',n,cap,{fmt:euro}),r.ok?total('Tagasi '+form.hours+' h pärast',euro(termPay({n,rate:b.rate*k.times,from:0,to:form.hours*3600e3}))):note(r.text,'bad'))
  })
  const held=(a.terms||[]).map((o,i)=>{
    return card(row({lead:'clock',title:euro(o.n)+' → '+euro(termPay(o)),sub:'Kontole '+when(o.to)+' · '+pct(o.rate)+' tunnis',value:chip('Veel '+left(o.to-now))}),
      bar((now-o.from)/(o.to-o.from)),keyed(button('Katkesta ilma intressita',()=>act({unlock:i}),'sm'),'held'+i))
  })
  return [card(heading('Uus hoius','kontol '+euro(a.balance)),field,segmented(terms.map(o=>({id:o.hours,text:o.hours+' h',sub:pct(b.rate*o.times)+'/h'})),form.hours,h=>{form.hours=h;draw()},{wrap:true,label:'Hoiuse tähtaeg'}),out,go),
    heading('Sinu hoiused'),card(limit('Hoiuseid korraga',a.terms.length,mostTerms,{sub:'Lõppenud hoius tuleb koos intressiga ise kontole. Laenu ajal uut hoiust teha ei saa.'})),...held]
}
function loan(a,b,now){
  const l=a.loan
  if(l){
    const late=now>=l.due,e=euros('Tagasimakse eurodes',form.repay||Math.min(a.balance,l.owed)),pay=button('Maksa',()=>act({repay:Math.floor(+e.input.value)}),'go'),say=el('div','app-part')
    const field=follow(e,'repay',pay,n=>{const r=try_(repay,a,n);pay.disabled=!r.ok;say.replaceChildren(...r.ok?[]:[note(r.text,'bad')])})
    const all=keyed(button('Maksa kõik · '+euro(l.owed),()=>act({repay:'all'})),'all');all.disabled=!try_(repay,a,'all').ok
    return [card(figure('Võlgu',euro(l.owed),null,late?chip('Tähtaeg möödas','bad'):chip('Veel '+left(l.due-now),l.due-now<3600e3?'warn':'')),bar((now-l.from)/(l.due-l.from)),
        facts(['Laenatud',euro(l.n)],l.fee&&['Võlakotkas OÜ tasu',euro(l.fee)],l.paid+l.taken&&['Tagasi makstud',euro(l.paid+l.taken)],['Tähtaeg',when(l.due)]),
        limit('Intress, kõige rohkem laenusumma',l.int,l.n,{fmt:euro,sub:pct(l.rate)+' tunnis'}),late&&note(`Tähtaeg möödus ${left(now-l.due)} tagasi. Võlakotkas OÜ on asjaga tegelemas.`,'bad')),
      card(heading('Maksa tagasi','kontol '+euro(a.balance)),inline(field,pay),say,all),
      card(heading('Kui hilined'),facts(['Tasu ühe korra',lending.fee+'%, vähemalt '+euro(lending.minFee)],['Võlakotkas võtab korraga','kuni '+euro(lending.visit)]),
        note('Enne laenu tagasimaksmist ei saa teha uut hoiust, võtta uut laenu ega vahetada panka.'))]
  }
  const top=offer(a,now),e=euros('Laenusumma eurodes',form.borrow||top),out=el('div','app-part'),take=button('Võta laen',()=>act({borrow:Math.floor(+e.input.value)}),'go')
  const field=follow(e,'borrow',take,n=>{const r=try_(borrow,a,n);take.disabled=!r.ok;out.replaceChildren(limit('Sinu laenupiir praegu',n,top,{fmt:euro}),...r.ok?[]:[note(r.text,'bad')])})
  const c=a.credit||{},first=!(c.good+c.late),again=c.last==='late'
  return [card(figure('Saad laenata kuni',euro(top),null,chip(pct(b.lend)+' tunnis')),field,out,facts(['Raha tuleb','pangakontole'],['Tagasi',lending.hours+' h jooksul'],['Intressi kokku','kuni laenusumma'],['Laene korraga','1']),take),
    card(heading('Kust piir tuleb'),facts([lending.times+'× kontojääk',euro(lending.times*a.balance)],[lending.weekTimes+'× nädala teenistus',euro(lending.weekTimes*weekEarned(a,now))],['Kõrgeim laen',euro(lending.most)]),
      note(first?`Esimene laen on kuni ${euro(lending.starter)}. Kui maksad õigel ajal, loeb järgmisel suurem neist kahest.`:again?`Pärast hilinenud laenu on järgmine kuni ${euro(lending.starter)}.`:`Loeb suurem, vähemalt ${euro(lending.starter)} ja kuni ${euro(lending.most)}.`)),
    note(`Hilinejalt võtab Võlakotkas OÜ tasu ${lending.fee}%, vähemalt ${euro(lending.minFee)}, ja kuni ${euro(lending.visit)} korraga.`)]
}
function draw(){
  if(!box||!open())return
  const a=read(),b=bankOf(a.bank),now=clock()
  if(!b)page='account'
  redraw(box,...!b?none():page==='terms'?deposits(a,b,now):page==='loan'?loan(a,b,now):page==='log'?[list(...entries(a,logSize)),note('Alles on viimased '+logSize+' tehingut.')]:account(a,b,now))
}
onSetup(()=>{
  ({box}=mount('bankapp','Pank','bankApp'))
  phoneApp.addApp('bankapp',{title:'Pank',page:()=>titles[page],el:box,show:on=>{if(on)draw();else page='account'},
    back(){if(page==='account')return false;const from=page;go('account');box.querySelector('[data-key="'+from+'"]')?.focus();return true}})
  // A term that ended since the last look, here or while away, is told once.
  setInterval(()=>{
    if(!net?.online)return
    const said=+localStorage.getItem('pankHoius')||0,back=ended(read(),said)
    if(!said||back.last>said)localStorage.setItem('pankHoius',back.last||clock())
    if(said&&back.got){toast('📱 Pank: hoius lõppes · €'+back.got+' on kontol');sound.ping?.()}
  },5000)
  setInterval(()=>{if(open()&&!box.querySelector('input:focus'))draw()},10000)
})
