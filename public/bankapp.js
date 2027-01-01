// B1592: the phone's Pank. The account of the bank you chose (B902) with the interest so far and per hour, the
// term deposits (1, 6 or 24 real hours) and the statement. B2247: the table of interest (interest-rules.js), the risk deposit with
// its chance and its largest loss said before one confirms, and the notice of new terms before they begin. Terms move money only
// inside the account, so the phone does them anywhere; cash in and out stays at a branch, so a robbery still
// takes what is in your pocket. The server keeps everything (server/money.mjs).
// B1596: a loan from the same bank (bank-rules.js offer, borrow, repay): the offer, taking it, the due countdown, the
// interest so far and paying back part or all; late, Võlakotkas OÜ comes (inkasso.js).
// B2028: three pages: the account with the latest entries, the deposits, the loan. Each limit stands where it matters with
// how much of it is used, and whether a move is allowed is asked from the very rule the server runs (try_ below).
import {banks,bankOf,accrue,before,isNew,balanceDay,promise,riskOffer,lockRisk,lag,terms,ended,mostTerms,logSize,termGain,euro,exact,offer,weekEarned,owe,lending,guestFee,lock,borrow,repay,withdrawable,moveFee} from './bank-rules.js'
import {steps,places,parts,placeOf,perDay,fill,none as empties,risks,riskOf,riskHours} from './interest-rules.js'
import {purse} from './purse.js'
import {dealsPage,dealsLine,onDealsDrawn} from './deal-page.js' // B2317
import {toast} from './hud.js'
import {active as scene} from './cutscene.js'
import * as sound from './sound.js'
import {el,mount,button,euros,inline,segmented,card,heading,figure,facts,note,chip,row,list,bar,empty,limit,total,table,sheet,keyed,redraw} from './phone-ui.js'
import {onSetup,net,phoneApp,w,distance} from './game.js'
import {loanBy} from './fame-effects.js'
const trust=()=>loanBy(net?.maine?.s) // B2119: the bank asks for one's name in business

const words={in:'Sissemakse',out:'Väljamakse',fee:'Tasu',interest:'Intress',term:'Hoiusele',back:'Hoiuselt tagasi',move:'Panga vahetus',
  loan:'Laen',repay:'Laenu tagasimakse',debt:'Võlakotkas OÜ',bourse:'Börs',dividend:'Dividend',card:'Kaardimakse',casino:'Kasiino',risk:'Riskihoiusele',won:'Riskihoius läks hästi',lost:'Riskihoius läks halvasti',deal:'Tehing firmaga',bill:'Püsikulud'}
const titles={account:'',terms:'Hoius',risk:'Riskihoius',rates:'Intressid',loan:'Laen',log:'Kontoliikumised',deals:'Tehingud'}
const form={term:'',hours:24,risk:'',kind:risks[0].id,ask:false,bank:'',borrow:'',repay:''} // what is being written, kept while the view is drawn again
let box,page='account'
const open=()=>phoneApp.open&&phoneApp.app==='bankapp'
const clock=()=>net?.now?net.now():Date.now() // the server's clock: the due time and the terms are its own
const read=()=>{const a=structuredClone(purse.account()),now=clock();accrue(a,now);owe(a,now);return a}
async function act(op){const r=await purse.bank(op);toast(r.text);if(r.ok){if(op.unlock!==undefined)localStorage.setItem('pankHoius',clock()+1000);form.term=form.risk=form.borrow=form.repay=''}form.ask=false;draw()}
// What the server's rule would say to this move now: run on a copy of the account.
const try_=(rule,a,...args)=>rule(structuredClone(a),...args,clock())
const when=t=>new Date(t).toLocaleString('et-EE',{weekday:'short',hour:'2-digit',minute:'2-digit'})
const dayAt=t=>new Date(t).toLocaleString('et-EE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
const pct=n=>String(+n.toFixed(2)).replace('.',',')+'%'
function left(ms){const m=Math.max(0,Math.ceil(ms/60000));return m>=60?Math.floor(m/60)+' h '+m%60+' min':m+' min'}
const go=p=>{page=p;form.ask=false;box.scrollTop=0;draw();phoneApp.refresh()}
const most=b=>b.limit>=1e9?'piiranguta':euro(b.limit)
const feeText=(flat,share)=>[flat&&euro(flat),share&&pct(share)].filter(Boolean).join(' + ')||'tasuta'
const entries=(a,n)=>(a.log||[]).slice().reverse().slice(0,n).map(e=>row({lead:e.n<0?'out':'in',title:words[e.k]||e.k,sub:when(e.t),value:el('b',e.n<0?'':'ph-good',(e.n<0?'−':'+')+euro(Math.abs(e.n)))}))

const fine=n=>n.toLocaleString('et-EE',{maximumSignificantDigits:2})+'%' // small shares keep two digits
const held=a=>(a.terms||[]).length
// B2247: new terms: told a week ahead, and for some days after they have begun.
const newsFor=3*864e5
function news(a,now,link=true){
  if(!a.from||now>a.from+newsFor)return null
  const soon=now<a.from
  return card(heading('Uued tingimused',soon?'alates '+dayAt(a.from):'kehtivad'),
    note('Pangaintress ja aktsiate dividendid '+(soon?'muutuvad':'muutusid')+'. Mida rohkem raha seisab, seda vähem toob iga lisaeuro. Hoiuse summal ülempiiri ei ole. Uus on riskihoius.'),
    note(soon?'Hoiused, mille teed enne seda, lõpevad vanadel tingimustel.':'Varem tehtud hoiused lõpevad vanadel tingimustel.'),link&&keyed(button('Vaata uut tabelit',()=>go('rates')),'news'))
}
const upTo=n=>n>=1e6?'€'+n/1e6+' mln':euro(n)
// The whole table: every step, for the bank picked and each place of the money.
function rates(a,now){
  const id=form.bank||a.bank||banks[0].id,b=bankOf(id),day=n=>perDay(fill(empties(),n))*parts[id]
  return [now<(a.from||0)&&news(a,now,false),card(heading('Intress','% päevas'),segmented(banks.map(o=>({id:o.id,text:o.name})),id,o=>{form.bank=o;draw()},{wrap:true,label:'Pank'}),
      table(['Raha kuni',...places.map(p=>p.hours?p.hours+' h':'Konto')],steps.map(([to,v])=>[to===Infinity?'rohkem':upTo(to),...places.map(p=>fine(v*parts[id]*p.part).slice(0,-1))])),
      note('Kokku loevad konto ja kõik hoiused. Iga rida kehtib ainult oma vahemiku eurodele: esimesed '+euro(steps[0][0])+' teenivad esimese rea järgi, järgmised teise järgi.')),
    card(heading('Kui kõik on 24 h hoiusel'),facts(...[1000,10000,100000,1000000].map(n=>[euro(n),exact(day(n))+' päevas'])),note('Panga tasud: sisse '+feeText(0,b.fee)+', välja '+feeText(...b.out)+', üleviimine '+pct(b.move)+'.'))].filter(Boolean)
}
async function toMachine(){
  await w.trip?.load()
  const a=(w.trip?.nation||[]).filter(s=>s.kind==='atm').sort((a,b)=>distance(a)-distance(b))[0]
  if(!a)return toast('Kaart alles laeb · proovi kohe uuesti')
  w.trip.choose(a);toast('Tee on kaardil · '+a.name);phoneApp.close(false)
}
function none(){
  return [empty('bankapp','Sul pole veel pangakontot','Ava konto sularahaautomaadis. Kontol olev raha jääb alles ka siis, kui sind röövitakse või nokauti lüüakse, ja teenib intressi ka siis, kui sa midagi ei tee.',button('Juhata lähima automaadini',toMachine,'go','route')),
    heading('Pangad'),list(...banks.map(o=>row({lead:'bankapp',title:o.name,sub:o.where+' · korraga välja '+(o.limit>=1e9?'piiranguta':'kuni '+euro(o.limit)),value:''}))),list(keyed(row({lead:'star',title:'Tehingud',sub:dealsLine(),value:'',fn:()=>go('deals')}),'deals'),ratesRow())]
}
const ratesRow=()=>keyed(row({lead:'coin',title:'Intressid',sub:'Kõik pangad ja tähtajad',value:'',fn:()=>go('rates')}),'rates')
function account(a,b,now){
  const l=a.loan,rows=entries(a,3)
  const fresh=isNew(a,now),risk=(a.terms||[]).filter(t=>t.risk),safe=(a.terms||[]).filter(t=>!t.risk),sum=l=>l.reduce((n,t)=>n+t.n,0)
  const top=card(figure(b.name,euro(a.balance)),facts(['Sularaha taskus',euro(purse.cash)],['Konto intress päevas','umbes '+exact(balanceDay(a,now))]),
    note((fresh?'':'Praegu intress kuni '+euro(before.cap)+' pealt. ')+'Eemal olles koguneb konto intress kuni '+lag+' h.'))
  top.classList.add('account')
  return [news(a,now),top,heading('Viimased liikumised'),rows.length?list(...rows,keyed(row({lead:'clock',title:'Kõik kontoliikumised',value:Math.min(logSize,a.log.length),fn:()=>go('log')}),'log')):card(empty('clock','Liikumisi veel pole')),
    list(...[keyed(row({lead:'star',title:'Tehingud',sub:dealsLine(),value:'',fn:()=>go('deals')}),'deals'),keyed(row({lead:'clock',title:'Hoius',sub:safe.length?safe.length+(safe.length>1?' hoiust':' hoius')+' käib':'Intress on teada ette',value:euro(sum(safe)),fn:()=>go('terms')}),'terms'),
      fresh&&keyed(row({lead:'coin',title:'Riskihoius',sub:'Toob rohkem, aga osa võib kaduda',value:euro(sum(risk)),fn:()=>go('risk')}),'risk'),ratesRow(),
      keyed(row({lead:'coin',title:'Laen',sub:l?now>=l.due?'Tähtaeg möödas':'Võlgu · veel '+left(l.due-now):'Saad laenata kuni',value:el('b',l&&now>=l.due?'ph-bad':'',euro(l?l.owed:offer(a,now,trust()))),fn:()=>go('loan')}),'loan')].filter(Boolean)),
    heading('Sularaha automaadis'),card(facts(['Korraga välja kuni',most(b)],['Praegu saad välja',euro(withdrawable(a))],['Tasu välja võttes',feeText(...b.out)],['Tasu sisse pannes',feeText(0,b.fee)],['Teise panga automaat','+ '+euro(guestFee)+' kord'],
      ['Panga vahetus',l?'pärast laenu':b.move+'% jäägist · '+euro(moveFee(a,now))]),note(`Raha sisse ja välja: oma panga automaat või kontor (${b.where}).`))].filter(Boolean)
}
// The part of a form that follows what is written in it. check: the rule's answer; the button goes with it.
function follow(e,key,b,show){const f=()=>{form[key]=e.input.value;show(Math.floor(+e.input.value)||0,b)};e.input.oninput=f;keyed(e.input,key);keyed(b,key+'-go');f();return e.box}
const slots=(a,text)=>card(limit('Hoiuseid korraga',held(a),mostTerms,{sub:text+' Laenu ajal uut hoiust teha ei saa.'}))
function deposits(a,b,now){
  const e=euros('Hoiuse summa eurodes',form.term||Math.min(a.balance,500)),out=el('div','app-part'),fresh=isNew(a,now)
  const go=button('Tee hoius',()=>act({term:{n:Math.floor(+e.input.value),hours:form.hours}}),'go')
  const field=follow(e,'term',go,n=>{
    const r=try_(lock,a,n,form.hours)
    go.disabled=!r.ok
    if(!r.ok)return out.replaceChildren(note(r.text,'bad'))
    const gain=fresh?promise(a,n,form.hours).gain:termGain({n,rate:before.rate[b.id]*before.times[form.hours],from:0,to:form.hours*3600e3})
    out.replaceChildren(facts(['Intress',exact(gain)],['Päevas',fine(gain/n*100*24/form.hours)]),total('Tagasi '+form.hours+' h pärast',exact(n+gain)))
  })
  const mine=(a.terms||[]).map((o,i)=>o.risk?null:card(row({lead:'clock',title:euro(o.n)+' → '+exact(o.n+termGain(o)),sub:'Kontole '+when(o.to),value:chip('Veel '+left(o.to-now))}),
    bar((now-o.from)/(o.to-o.from)),keyed(button('Katkesta ilma intressita',()=>act({unlock:i}),'sm'),'held'+i))).filter(Boolean)
  return [card(heading('Uus hoius','kontol '+euro(a.balance)),field,segmented(terms.map(o=>({id:o.hours,text:o.hours+' h'})),form.hours,h=>{form.hours=h;draw()},{wrap:true,label:'Hoiuse tähtaeg'}),out,
      note(fresh?'Mida rohkem raha pangas, seda väiksem on lisaraha intress.':'Praegu üks hoius kuni '+euro(before.cap)+'.'),go),
    list(ratesRow()),heading('Sinu hoiused'),slots(a,'Lõppenud hoius tuleb koos intressiga ise kontole.'),...mine]
}
// B2247: the risk deposit: how often it goes badly, what is lost then, and what it brings on average, before anything is asked.
function risky(a,b,now){
  const e=euros('Riskihoiuse summa eurodes',form.risk||Math.min(a.balance,500)),out=el('div','app-part'),k=riskOf(form.kind)
  const next=button('Edasi',()=>{form.ask=true;draw()},'go')
  const sums=n=>{const o=riskOffer(a,n,k.id);return [facts(['Läheb hästi',(100-k.bad)+' korda 100-st'],['Siis saad juurde',exact(o.win)],['Läheb halvasti',k.bad+' korda 100-st'],['Siis kaotad',exact(o.lose)],['Keskmiselt juurde',exact(o.mean)],['Tavaline hoius annaks',exact(promise(a,n,riskHours).gain)])]}
  const field=follow(e,'risk',next,n=>{const r=try_(lockRisk,a,n,k.id);next.disabled=!r.ok;out.replaceChildren(...r.ok?sums(n):[note(r.text,'bad')])})
  const mine=(a.terms||[]).filter(t=>t.risk).map(o=>card(row({lead:'coin',title:euro(o.n)+' · '+riskOf(o.risk).name,sub:'Tulemus '+when(o.to),value:chip(o.to>now?'Veel '+left(o.to-now):'Kohe')}),bar((now-o.from)/(o.to-o.from)),
    facts(['Läheb hästi','+ '+exact(o.win)],['Läheb halvasti','− '+exact(o.lose)])))
  const n=Math.floor(+form.risk||+e.input.value||0),ready=form.ask&&try_(lockRisk,a,n,k.id).ok,shut=()=>{form.ask=false;draw();box.querySelector('[data-key="risk-go"]')?.focus()}
  return [card(heading('Uus riskihoius','kontol '+euro(a.balance)),field,segmented(risks.map(o=>({id:o.id,text:o.name,sub:'kaotus kuni '+o.lose+'%'})),form.kind,v=>{form.kind=v;draw()},{wrap:true,label:'Riskihoiuse liik'}),out,
      note('Kestab '+riskHours+' h. Enne lõppu raha tagasi ei saa. Juurde saadud rahalt maksu ei võeta ja kaotust maksust maha ei arvata.'),next),
    heading('Sinu riskihoiused'),slots(a,'Tavalised ja riskihoiused loevad koos.'),...mine,
    ...ready?sheet('Riskihoius',shut,facts(['Paned',euro(n)],['Tulemus',riskHours+' h pärast']),...sums(n),note('Rohkem kui '+exact(riskOffer(a,n,k.id).lose)+' kaotada ei saa. Enne lõppu raha tagasi ei saa.'),
      keyed(button('Teen riskihoiuse',()=>act({risk:{n,id:k.id}}),'go'),'main')):[]]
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
  const top=offer(a,now,trust()),e=euros('Laenusumma eurodes',form.borrow||top),out=el('div','app-part'),take=button('Võta laen',()=>act({borrow:Math.floor(+e.input.value)}),'go')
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
  if(!b&&page!=='rates'&&page!=='deals'||page==='risk'&&!isNew(a,now))page='account'
  redraw(box,...page==='rates'?rates(a,now):page==='deals'?dealsPage(a,()=>go('deals')):!b?none():page==='terms'?deposits(a,b,now):page==='risk'?risky(a,b,now):page==='loan'?loan(a,b,now):page==='log'?[list(...entries(a,logSize)),note('Alles on viimased '+logSize+' liikumist.')]:account(a,b,now))
}
// B2317: straight to the deals, from an owner's talk.
export function openDeals(){if(!phoneApp.open)phoneApp.toggle?.();phoneApp.use('bankapp');go('deals')}
onSetup(()=>{
  onDealsDrawn(()=>draw());({box}=mount('bankapp','Pank','bankApp'))
  phoneApp.addApp('bankapp',{title:'Pank',page:()=>titles[page],el:box,show:on=>{if(on)draw();else page='account'},
    back(){if(form.ask){form.ask=false;draw();return true}if(page==='account')return false;const from=page;go('account');box.querySelector('[data-key="'+from+'"]')?.focus();return true}})
  // A deposit that ended since the last look, here or while away, is told once, and so are new terms (B2247).
  let asked=0,told=false
  setInterval(()=>{
    if(!net?.online||!purse.ready||document.getElementById('loading')?.hidden===false||scene())return // a word under the loading screen or a scene is lost
    const raw=purse.account(),now=clock(),a=read(),said=+localStorage.getItem('pankHoius')||0,all=['back','won','lost'].map(k=>ended(a,said,k)),last=Math.max(...all.map(o=>o.last)),[back,won,lost]=all.map(o=>o.got)
    if(!said||last>said)localStorage.setItem('pankHoius',last||now)
    if(said&&(back||won||lost)){
      toast('📱 Pank: '+[back&&'hoius lõppes · €'+back+' on kontol',won&&'riskihoius läks hästi · €'+won+' on kontol',lost&&'riskihoius läks halvasti · tagasi €'+lost].filter(Boolean).join(' · '));sound.ping?.()
    }
    // How a risk deposit ended the server alone knows: a look at the account brings it.
    if(raw.terms?.some(t=>t.risk&&t.to<now)&&now-asked>30000){asked=now;purse.bank({collect:true}).then(()=>draw())}
    if(raw.from&&now<raw.from+newsFor&&+localStorage.getItem('pankTeade')!==raw.from){
      if(open()&&page==='account'||page==='rates'){localStorage.setItem('pankTeade',raw.from);phoneApp.mark('bankapp',0);return}
      if(told)return
      told=true;phoneApp.mark('bankapp',1) // on the phone's button and the app until it has been read there
      toast('📱 Pank: uued intressid '+(now<raw.from?'alates '+dayAt(raw.from):'kehtivad'));sound.ping?.()
    }
  },5000)
  setInterval(()=>{if(open()&&!box.querySelector('input:focus'))draw()},10000)
})
