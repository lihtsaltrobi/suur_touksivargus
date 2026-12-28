// B1569: the phone's Börs (invest-rules.js, server/invest.mjs). Kraanivee AS with its live price and the dividend
// so far, and the players' coins: buy, sell, make your own, pump it with Telegram adverts and dump it. The server
// keeps everything; this only asks and draws.
// B2028: two pages (the share, the coins) and a sheet that slides up for every trade: how much, what pays (B2027), the sum
// and where the money goes, before the button. The limits the server checks stand there with how much of them is used.
import {share,coin,most,rate,lag,euro as coinEuro,priceCents,trade,exact,affordable,quoteFor,coinsFor,buyCost,sellPay,dumpAt,newest,validName,validSym} from './invest-rules.js'
import {bankOf,euro} from './bank-rules.js'
import {purse} from './purse.js'
import {toast} from './hud.js'
import {el,mount,button,label,actions,number,euros,input,field,inline,segmented,card,heading,figure,facts,note,chip,row,list,avatar,empty,limit,total,sheet,keyed,redraw} from './phone-ui.js'
import {onSetup,net,phoneApp} from './game.js'

const day=86400e3,count=n=>n.toLocaleString('et-EE'),whole=v=>{const n=+v;return Number.isSafeInteger(n)&&n>0?n:0}
let box,view=null,page='share',range=1,picked='',live=()=>{}
// The open sheet: {kind:'trade',asset,side,amount} (shares; euros of a coin bought, coins sold), {kind:'make',name,sym}, {kind:'pump',amount}.
let form=null
const open=()=>phoneApp.open&&phoneApp.app==='bourse'
const ask=o=>net.send({invest:o})
// B2027: what pays for a buy, a new coin and its adverts: the account while it has money, else the pocket, until the player
// picks. Sales and dividends go to the account, or to the pocket of who has none (server/invest.mjs).
const account=()=>{const a=purse.account();return bankOf(a.bank)?a:null}
const from=()=>{const a=account();return a?picked||(a.balance>0?'bank':'cash'):'cash'}
const money=()=>from()==='bank'?account().balance:purse.cash
const goes=()=>account()?'pangakontole':'rahakotti'
const short=need=>need>money()?(from()==='bank'?'Pangakontol on ':'Sularaha on ')+euro(money())+', vaja '+euro(need)+'.':''
const show=(p,key)=>{page=p;form=null;box.scrollTop=0;draw();phoneApp.refresh();if(key)focus(key)}
// To the element of that name, or in a sheet whose button is not ready yet to its first choice.
const focus=key=>(box.querySelector('[data-key="'+key+'"]:enabled')||box.querySelector('.ph-sheet .ph-seg button'))?.focus({preventScroll:true})
let opener=''
function start(f,key){form=f;opener=key;draw();focus('main')}
function shut(){form=null;draw();focus(opener)}

// The share's price over the last days as a line, its ends, and how much it moved. The price is a function of the clock, so nothing is stored.
function trend(now,days){
  const n=60,p=Array.from({length:n+1},(_,i)=>priceCents(now-(n-i)*days*day/n)),low=Math.min(...p),high=Math.max(...p),span=high-low||1
  const line='M'+p.map((v,i)=>(i/n*100).toFixed(1)+' '+(52-(v-low)/span*48).toFixed(1)).join('L')
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('class','ph-line');svg.setAttribute('viewBox','0 0 100 56');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true')
  svg.innerHTML=`<path d="${line}L100 56L0 56z"/><path d="${line}"/>` // numbers only
  const up=(p[n]/p[0]-1)*100
  return {svg,low,high,up,text:(up<0?'−':'+')+Math.abs(up).toFixed(1).replace('.',',')+'% · '+(days===1?'24 h':days+' p')}
}

function shares(){
  const s=view.share,now=net.now(),price=priceCents(now),t=trend(now,range),e=view.earn,since=s.qty>0?Math.min(lag,Math.max(0,now-s.at)):0
  const sell=keyed(button('Müü',()=>start({kind:'trade',asset:share.id,side:'sell',amount:Math.min(10,s.qty)},'sell')),'sell');sell.disabled=!s.qty
  const take=keyed(button('Võta välja',()=>ask({claim:true}),'','drop'),'claim');take.disabled=!s.due
  return [card(row({lead:'drop',title:share.name,sub:share.motto,value:chip(share.id)}),figure('Aktsia hind',exact(price),null,chip(t.text,t.up<0?'bad':'good')),t.svg,
      el('div','ph-ends',el('span','','madalaim '+exact(t.low)),el('span','','kõrgeim '+exact(t.high))),
      segmented([[1,'24 h'],[3,'3 päeva'],[7,'7 päeva']].map(([id,text])=>({id,text})),range,v=>{range=v;draw()},{label:'Graafiku aeg'}),
      actions(keyed(button('Osta',()=>start({kind:'trade',asset:share.id,side:'buy',amount:10},'buy'),'go'),'buy'),sell)),
    card(figure('Sinu osalus',euro(Math.round(s.qty*price/100)),null,chip(count(s.qty)+' aktsiat')),limit('Aktsiaid inimese kohta',s.qty,most,{sub:'Juurde saad osta veel '+count(most-s.qty)+'.'})),
    card(heading('Dividend',String(rate*100).replace('.',',')+'% tunnis'),figure('Kogunenud',exact(s.dueCents??s.due*100)),take,facts(['Raha läheb',goes()]),
      limit('Koguneb kuni '+lag/3600e3+' h',Math.floor(since/3600e3),lag/3600e3,{fmt:h=>h+' h',sub:'Väljavõtmine ja iga tehing alustavad uuesti. Makstakse täiseurod, sendid jäävad alles.'}),
      e&&limit('Teenimise piir tunnis',Math.min(e.of,e.of-e.left),e.of,{fmt:euro,sub:'Ühine kogu mängus teenitud rahale, korraga kuni '+euro(e.each).replace(/\s/g,'\u00a0')+'. Mis üle läheb, jääb ootele.'})),
    list(keyed(row({lead:'coin',title:'Krüptomündid',sub:'Mängijate tehtud mündid',value:count(view.coins.length),fn:()=>show('coins')}),'coins'))]
}
function coins(){
  const rows=view.coins.map(c=>{
    const have=view.hold[c.sym]||0,own=c.sym===view.own,buy=!c.dumped&&keyed(button('Osta',()=>start({kind:'trade',asset:c.sym,side:'buy',amount:20},'buy'+c.sym),'go'),'buy'+c.sym)
    const sell=have>0&&keyed(button('Müü',()=>start({kind:'trade',asset:c.sym,side:'sell',amount:have},'sell'+c.sym)),'sell'+c.sym)
    return card(row({lead:avatar(c.name),title:c.name,sub:c.sym+' · looja '+c.by,value:coinEuro(c.price),under:'münt'}),
      (own||c.dumped||c.pumping)&&el('div','ph-chips',own&&chip('Sinu münt'),c.dumped?chip('Dumpitud, osta ei saa','bad'):c.pumping&&chip('Pump käib','good')),
      facts(['Kogumis',euro(c.pool)],have>0&&['Sul on',count(have)+' '+c.sym]),(buy||sell)&&actions(...[buy,sell].filter(Boolean)))
  })
  if(!rows.length)rows.push(card(empty('coin','Münte veel pole','Tee esimene!')))
  const c=view.coins.find(c=>c.sym===view.own)
  const mine=view.own?card(heading('Pumpa oma münti',view.own),note('Telegrami reklaam toob krüptovennad, kes '+coin.pump.minutes+' min jooksul ostavad.'),facts(['Reklaam',euro(coin.pump.min)+'–'+euro(coin.pump.max)],['Korraga','1 reklaam'],['Uus münt','pärast dumpi']),
      c?.pumping?note('Reklaam juba jookseb.'):keyed(button('Telli reklaam',()=>start({kind:'pump',amount:100},'pump'),'go'),'pump')):
    card(heading('Loo oma münt',euro(coin.make)),note('Hind tõuseb iga ostuga. Kui dumpid, võtad kogumist ostjate raha.'),facts(['Saad',count(coin.premine)+' münti'],['Omi münte korraga','1']),
      keyed(button('Loo münt',()=>start({kind:'make',name:'',sym:''},'make'),'go'),'make'))
  return [note('Müük maksab kõige rohkem nii palju, kui mündi kogumis on. Nimekirjas on '+newest+' uuemat münti ja need, mida sul on.'),...rows,mine]
}

// ---- The sheet. Its parts that follow the amount are drawn again by live(), so a field being written in is left alone.
const payer=()=>{
  const a=account()
  return [heading('Raha tuleb'),a?segmented([{id:'bank',text:'Pank',sub:euro(a.balance)},{id:'cash',text:'Sularaha',sub:euro(purse.cash)}],from(),k=>{picked=k;draw()},{label:'Millega maksad'}):facts(['Sularahast',euro(purse.cash)]),
    !a&&note('Pangakontoga saab maksta ka kontolt. Konto saad avada sularahaautomaadis.')]
}
const receiver=()=>[facts(['Raha läheb',goes()]),!account()&&note('Sul pole pangakontot. Kui avad selle sularahaautomaadis, läheb müügiraha kontole.')]
const steps=(set,...list)=>el('div','ph-steps',...list.map(([text,n],i)=>keyed(button(text,()=>set(n()),'sm'),'step'+i)))
function amountField(f,name,unit){
  const i=unit?euros(name,f.amount):{input:number(name,f.amount)};i.box||=i.input;keyed(i.input,'amount')
  i.input.oninput=()=>{f.amount=i.input.value;live()}
  return {box:i.box,set:n=>{f.amount=Math.max(0,n);i.input.value=f.amount;live()},add:k=>()=>whole(f.amount)+k}
}
function tradeSheet(f){
  const isShare=f.asset===share.id,c=()=>view.coins.find(c=>c.sym===f.asset),have=isShare?view.share.qty:view.hold[f.asset]||0
  if(!isShare&&!c()||f.side==='sell'&&!have)return null
  const buying=f.side==='buy',out=el('div','app-part');let at
  const a=amountField(f,isShare?'Mitu aktsiat':buying?'Mitme euro eest':'Mitu münti',!isShare&&buying)
  const max=()=>!buying?have:isShare?affordable(priceCents(at),money(),have):money()
  const go=keyed(button('',()=>{
    const n=whole(f.amount),o={asset:f.asset}
    if(buying)o.from=from()
    if(isShare){o.n=n;o.at=at}else o[buying?'euros':'n']=n
    ask({[f.side]:o});shut()
  },'go'),'main'),maxStep=['',max]
  const part=isShare||buying?[['+1',a.add(1)],['+10',a.add(10)],['+100',a.add(100)],maxStep]:[['Veerand',()=>Math.floor(have/4)],['Pool',()=>Math.floor(have/2)],['Kõik',()=>have]]
  const st=steps(a.set,...part)
  live=()=>{
    at=net.now()
    const n=whole(f.amount),parts=[];let stop='',text=''
    if(isShare){
      const price=priceCents(at),t=trade(price,n)
      parts.push(buying?limit('Aktsiaid inimese kohta',have,most,{plus:n,sub:'Juurde saad osta veel '+count(most-have)+'.'}):limit('Müüd oma aktsiatest',n,have),
        facts([count(n)+' × '+exact(price),exact(t.value)],['Tasu (0,5%, vähemalt €1)',exact(t.fee)],[buying?'Kokku':'Jääb',exact(Math.max(0,t.value+(buying?t.fee:-t.fee)))]),
        total(buying?from()==='bank'?'Läheb pangakontolt':'Läheb sularahast':'Tuleb '+goes(),euro(buying?t.cost:t.gain)))
      stop=!n?'Mitu aktsiat?':buying?have+n>most?'Kuni '+count(most)+' aktsiat inimese kohta.':short(t.cost):n>have?'Sul on '+count(have)+' aktsiat.':''
      text=(buying?'Osta ':'Müü ')+count(n)+' · '+euro(buying?t.cost:t.gain)
      if(!stop)parts.push(note('Raha liigub täiseurodes. Hind kehtib '+quoteFor/1000+' s ja uueneb ise.'))
    }else{
      const q=c(),k=buying?coinsFor(q.supply,n):n,sum=buying?k?buyCost(q.supply,k):0:sellPay(q.supply,Math.min(n,have),q.pool),dump=!buying&&f.asset===view.own&&n>=dumpAt
      parts.push(buying?facts(['Saad',count(k)+' '+q.sym],['Kogumis enne ostu',euro(q.pool)]):limit('Müüd oma müntidest',n,have),
        buying&&limit('Seda münti kokku',q.supply,coin.most,{plus:k}),!buying&&limit('Kogumist saad kuni',sum,q.pool,{fmt:euro}),total(buying?from()==='bank'?'Läheb pangakontolt':'Läheb sularahast':'Tuleb '+goes(),euro(sum)))
      stop=!n?buying?'Mitme euro eest?':'Mitu münti?':buying?q.dumped?'Dumpitud münti osta ei saa.':!k?'Selle eest ei saa ühtegi münti.':short(sum):n>have?'Sul on '+count(have)+' '+q.sym+'.':''
      if(!buying&&f.asset===view.own)parts.push(note(dump?'See on dump: '+count(dumpAt)+' või rohkem oma münti korraga sulgeb mündi, keegi ei saa seda enam osta ja kõik mängijad saavad teate.':'Alates '+count(dumpAt)+' mündist korraga on see dump: münt suletakse ja kõik saavad teate.',dump?'bad':''))
      else if(!stop)parts.push(note('Kui keegi jõuab enne sind, on summa veidi teine.'))
      text=(dump?'Dumpi ':buying?'Osta ':'Müü ')+count(buying?k:n)+' · '+euro(sum);go.classList.toggle('bad',dump)
    }
    if(stop)parts.push(note(stop,'bad'))
    label(go,text);go.disabled=!!stop
    if(isShare||buying)label(st.lastChild,'Kuni '+(isShare?count(max()):euro(max())))
    out.replaceChildren(...parts.filter(Boolean))
  }
  live()
  const q=c(),ways=[{id:'buy',text:'Ostan'},{id:'sell',text:'Müün'}].filter(o=>o.id==='buy'?!q?.dumped:have>0),sides=segmented(ways,f.side,v=>{f.side=v;f.amount=isShare?Math.min(10,v==='sell'?have:10):v==='sell'?have:20;draw()},{label:'Ost või müük'})
  return sheet((ways.length<2?buying?'Osta · ':'Müü · ':'')+(isShare?share.name:q.name+' · '+q.sym),shut,...ways.length>1?[sides]:[],a.box,st,...buying?payer():receiver(),out,go)
}
function makeSheet(f){
  const name=keyed(input({placeholder:'nt Tõuksimünt',maxLength:20,value:f.name}),'name'),sym=keyed(input({placeholder:'TÕUK',maxLength:5,value:f.sym}),'sym'),out=el('div','app-part')
  const go=keyed(button('Loo münt · '+euro(coin.make),()=>{ask({make:{name:f.name,sym:f.sym,from:from()}});shut()},'go'),'main')
  live=()=>{
    const stop=!validName(f.name)?'Nimi: 3–20 tähte või numbrit.':!validSym(f.sym)?'Sümbol: 3–5 tähte.':f.sym===share.id||view.coins.some(c=>c.sym===f.sym)?'Sümbol '+f.sym+' on juba võetud.':short(coin.make)
    out.replaceChildren(facts(['Saad',count(coin.premine)+' münti']),total(from()==='bank'?'Läheb pangakontolt':'Läheb sularahast',euro(coin.make)),...stop?[note(stop,'bad')]:[]);go.disabled=!!stop
  }
  name.oninput=()=>{f.name=name.value;live()};sym.oninput=()=>{f.sym=sym.value.toUpperCase();live()};live()
  return sheet('Loo oma münt',shut,inline(field('Nimi, 3–20 märki',name),field('Sümbol, 3–5 tähte',sym)),...payer(),out,go)
}
function pumpSheet(f){
  const c=view.coins.find(c=>c.sym===view.own);if(!c||c.pumping)return null
  const a=amountField(f,'Reklaami hind eurodes',true),out=el('div','app-part'),go=keyed(button('',()=>{ask({pump:whole(f.amount),from:from()});shut()},'go'),'main')
  live=()=>{
    const n=whole(f.amount),stop=n<coin.pump.min||n>coin.pump.max?'Reklaam maksab '+euro(coin.pump.min)+'–'+euro(coin.pump.max)+'.':short(n)
    out.replaceChildren(limit('Ühe reklaami ülempiir',n,coin.pump.max,{fmt:euro}),total(from()==='bank'?'Läheb pangakontolt':'Läheb sularahast',euro(n)),stop?note(stop,'bad'):note('Reklaam jookseb '+coin.pump.minutes+' min, korraga üks.'))
    label(go,'Telli reklaam · '+euro(n));go.disabled=!!stop
  }
  live()
  return sheet('Pumpa '+c.sym,shut,a.box,steps(a.set,['+10',a.add(10)],['+100',a.add(100)],['Kuni '+euro(coin.pump.max),()=>coin.pump.max]),...payer(),out,go)
}
function draw(){
  if(!box||!open())return
  if(!view){redraw(box,empty('bourse','Laen börsi…'));return}
  live=()=>{}
  const up=form&&{trade:tradeSheet,make:makeSheet,pump:pumpSheet}[form.kind](form)
  if(!up)form=null
  redraw(box,...page==='coins'?coins():shares(),...up||[])
}
function got(m){
  if(m.view)view=m.view
  if(m.coins&&view)view={...view,coins:[...m.coins,...view.coins.filter(c=>view.hold[c.sym]&&!m.coins.some(n=>n.sym===c.sym))]}
  if(m.error)toast(m.error)
  else if(m.text)toast(m.text)
  if(m.dump&&!m.view)toast('💣 '+m.dump.by+' dumpis oma mündi '+m.dump.name+' ('+m.dump.sym+') ja võttis '+euro(m.dump.pay)+'!')
  if(form&&box.querySelector('input:focus'))live();else draw()
}
onSetup(()=>{
  ({box}=mount('bourse','Börs'))
  phoneApp.addApp('bourse',{title:'Börs',page:()=>page==='coins'?'Krüptomündid':'',el:box,show:on=>{if(on){draw();ask({view:true})}else{page='share';form=null}},
    back(){if(form){shut();return true}if(page==='coins'){show('share','coins');return true}return false}})
  net.onInvest=got
  setInterval(()=>{if(open()&&view&&form)live()},5000) // a price is good for half a minute
  // The price moves by the minute; the dividend, the limits and the coins come from the server.
  setInterval(()=>{if(open()&&!form)ask({view:true})},20000)
})
