// B1569: the phone's Börs (invest-rules.js, server/invest.mjs): shares of the game's firms (B2035: firms.js, whose prices and
// news come from server/market.mjs) and the players' coins: buy, sell, make your own, pump it with Telegram adverts and dump
// it. The server keeps everything; this only asks and draws.
// B2028: pages (the market, a firm, the coins) and a sheet that slides up for every trade: how much, what pays (B2027), the
// sum and where the money goes, before the button. The limits the server checks stand there with how much of them is used.
// B2038: the fund, bonds, new firms, meetings and the board are in bourse-more.js.
// B2037: the portfolio (what one has, what came of it, orders that wait, the trades), orders at a price in the trade's sheet, a watch
// list and alerts. The first view and the sheet as it opens stay for who only wants to buy: the rest is one step further.
import {coin,howOf,euro as coinEuro,trade,exact,affordable,dealPrice,centsIn,tally,addUp,mostOrders,mostAlerts,quoteFor,coinsFor,buyCost,sellPay,dumpAt,newest,validName,validSym} from './invest-rules.js'
import {firmOf,sectors,sectorColor,grand,percent,quarter,dividendDay} from './firms.js'
import {ago} from './news-rules.js'
import {bankOf,euro} from './bank-rules.js'
import {purse} from './purse.js'
import {toast} from './hud.js'
import {el,mount,button,label,actions,number,euros,input,field,inline,segmented,card,heading,figure,facts,note,chip,row,list,avatar,empty,limit,total,table,sheet,keyed,redraw} from './phone-ui.js'
import {more,assetName,profits,titles} from './bourse-more.js'
import {fundId,askCost} from './invest-more-rules.js'
import {onSetup,net,phoneApp} from './game.js'

const lag=24, // hours of dividend that add up at most (server/market.mjs)
  count=n=>n.toLocaleString('et-EE'),whole=v=>{const n=+v;return Number.isSafeInteger(n)&&n>0?n:0}
let box,view=null,page='market',range=1,picked='',live=()=>{} // page: 'market', 'book', 'trades', 'coins', one of bourse-more.js's or a firm's id
let trail=[],span=30,book=null,past=null,fresh=[] // the pages before this one; the portfolio's range, page and older trades; notes to show
const told=new Map() // id -> a firm's page from the server: the graphs, its news and results
// The open sheet: {kind:'trade',asset,side,amount,when,price} (shares; euros of a coin bought, coins sold; when: 'now', or an order's kind
// with its price as written), {kind:'order',n}, {kind:'alert',asset,price}, {kind:'make',name,sym}, {kind:'pump',amount}.
let form=null
const open=()=>phoneApp.open&&phoneApp.app==='bourse'
const ask=o=>net.send({invest:{...o,more:true}}) // more: this page knows what came with B2038
// B2027: what pays for a buy, a new coin and its adverts: the account while it has money, else the pocket, until the player
// picks. Sales and dividends go to the account, or to the pocket of who has none (server/invest.mjs).
const account=()=>{const a=purse.account();return bankOf(a.bank)?a:null}
const from=()=>{const a=account();return a?picked||(a.balance>0?'bank':'cash'):'cash'}
const money=()=>from()==='bank'?account().balance:purse.cash
const goes=()=>account()?'pangakontole':'rahakotti'
const short=need=>need>money()?(from()==='bank'?'Pangakontol on ':'Sularaha on ')+euro(money())+', vaja '+euro(need)+'.':''
const graphOf=p=>p==='fund'?fundId:firmOf(p)?p:'' // the pages with a graph of their own
const isBook=()=>page==='book'||page==='trades'
const look=()=>ask(isBook()?{view:true,book:span}:{view:true})
const act=o=>ask(isBook()?{...o,book:span}:o) // what changes something; the portfolio comes back with it
const show=(p,key)=>{page=p;form=null;box.scrollTop=0;draw();phoneApp.refresh();if(key)focus(key);if(graphOf(p))ask({firm:graphOf(p)});else if(isBook())look()}
const go=p=>{trail.push(page);past=null;show(p)}
// To the element of that name, or in a sheet whose button is not ready yet to its first choice.
const focus=key=>(box.querySelector('[data-key="'+key+'"]:enabled')||box.querySelector('.ph-sheet .ph-seg button'))?.focus({preventScroll:true})
let opener=''
function start(f,key){form=f;opener=key;draw();focus('main')}
function shut(){form=null;draw();focus(opener)}

// Prices as a line, with a filled foot when it is large.
function curve(p,cls,h){
  const low=Math.min(...p),span=Math.max(...p)-low||1,n=p.length-1
  const line='M'+p.map((v,i)=>(i/n*100).toFixed(1)+' '+(h-4-(v-low)/span*(h-8)).toFixed(1)).join('L')
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('class',cls);svg.setAttribute('viewBox','0 0 100 '+h);svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true')
  svg.innerHTML=`<path d="${line}L100 ${h}L0 ${h}z"/><path d="${line}"/>` // numbers only
  return svg
}
const change=p=>p.at(-1)/p[0]-1
const tint=part=>part<0?'bad':'good'
const turn=()=>purse.account().from||0 // B2247: when the new dividends begin
// B2248: so many of the firm's shares are sold without the fee until then.
const freeOf=m=>net.now()<turn()?Math.min(m.free||0,m.qty):0
const aDay=v=>String(v).replace('.',',')+'% päevas',rateText=f=>aDay(dividendDay(f,net.now(),turn()))
const quote=id=>view.firms.find(m=>m.id===id)
const signed=c=>(c>0?'+':'')+exact(c),share=(part,of)=>of>0?percent(part/of):''
const sums=()=>addUp(view.firms.filter(m=>m.book).map(m=>tally(m.book,m.cents)))
const date=t=>new Date(t).toLocaleDateString('et-EE',{day:'numeric',month:'numeric'})
const clock=t=>date(t)+' '+new Date(t).toLocaleTimeString('et-EE',{hour:'2-digit',minute:'2-digit'})
const unsure=b=>b.old<b.qty?'osalt teadmata':'teadmata' // shares from before the trades were kept
const orderName=o=>({buy:'Osta ',sell:'Müü ',stop:'Müü '})[o.kind]+count(o.qty)+' · '+brief(firmOf(o.asset))
const orderWhen=o=>({buy:'kui hind langeb: ',sell:'kui hind tõuseb: ',stop:'kui hind langeb: '})[o.kind]+exact(o.cents)
const orderRow=o=>keyed(row({lead:'clock',title:orderName(o),sub:orderWhen(o)+(o.held?' · hoiul '+euro(o.held):''),value:exact(quote(o.asset).cents),under:'nüüd',fn:()=>start({kind:'order',n:o.n},'o'+o.n)}),'o'+o.n)
const thousands=k=>(k<0?'−':'')+count(Math.abs(k))
const dayText=t=>new Date(t).toLocaleString('et-EE',{weekday:'short',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})
const paper=(list,now,name)=>list.map(n=>el('div','ph-story',el('small','',(name?firmOf(n.id)?.name+' · ':'')+ago(n.at,now)),el('b','',n.title),n.line&&el('p','',n.line),chip(percent(n.move),tint(n.move))))
const brief=f=>f.name.replace(/ AS$/,'')
const badge=f=>avatar(f.name,sectorColor[f.sector])

function market(){
  const now=net.now(),mine=view.firms.filter(m=>m.qty>0),all=sums(),watched=view.firms.filter(m=>!m.qty&&m.watch),due=view.firms.reduce((n,m)=>n+m.due,0)
  const take=due>0&&keyed(button('Võta dividend välja · '+euro(due),()=>act({claim:true}),'','drop'),'claim')
  const line=m=>{
    const f=firmOf(m.id),up=change(m.day),r=row({lead:badge(f),title:brief(f),sub:m.qty?count(m.qty)+' aktsiat · '+euro(Math.round(m.qty*m.cents/100)):sectors[f.sector],
      value:el('span','ph-quote',curve(m.day,'ph-spark '+tint(up),28),el('span','',el('b','',exact(m.cents)),el('small','ph-'+tint(up),percent(up)))),fn:()=>go(m.id)})
    return keyed(r,'f'+m.id)
  }
  return [fresh.length&&card(heading('Teated'),...fresh.map(n=>el('div','ph-story',el('small','',ago(n.at,now)),el('b','',n.text)))),
    card(figure('Sinu aktsiad',euro(Math.round(all.value/100)),null,all.value>0&&chip(share(all.open,all.cost),tint(all.open))),take,
      keyed(button(view.orders.length?'Portfell · '+view.orders.length+' ootel':'Portfell',()=>go('book')),'book')),
    ...lower(),
    ...extra.rows(),
    mine.length&&heading('Sinu firmad','24 h'),mine.length&&list(...mine.map(line)),
    watched.length&&heading('Jälgid','24 h'),watched.length&&list(...watched.map(line)),
    heading(mine.length||watched.length?'Teised firmad':'Firmad','24 h'),list(...view.firms.filter(m=>!m.qty&&!m.watch).map(line)),
    view.news.length&&heading('Börsiuudised'),view.news.length&&card(...paper(view.news,now,true)),
    list(...[extra.boardRow(),keyed(row({lead:'coin',title:'Krüptomündid',sub:'Mängijate tehtud mündid',value:count(view.coins.length),fn:()=>go('coins')}),'coins')].filter(Boolean))].filter(Boolean)
}
// B2248: the week before the lower dividends: which firms, and which shares go without the fee.
function lower(){
  const mine=view.firms.filter(m=>freeOf(m)>0)
  return mine.length?[card(heading('Dividendid langevad'),facts(...mine.map(m=>[brief(firmOf(m.id)),dividendDay(firmOf(m.id),net.now(),turn()).toString().replace('.',',')+' → '+aDay(firmOf(m.id).rate)])),
    note('Uued dividendid algavad: '+dayText(turn())+'. Seni saad need aktsiad müüa ilma tasuta. See kehtib aktsiatele, mis sul olid teate päeval. Juurde ostetud aktsiatel on tasu nagu ikka.'))]:[]
}
const ranges=[[1,'Päev'],[7,'Nädal'],[30,'Kuu'],[0,'Kõik']].map(([id,text])=>({id,text}))
const ends=p=>el('div','ph-ends',el('span','','madalaim '+exact(Math.min(...p))),el('span','','kõrgeim '+exact(Math.max(...p))))
function portfolio(){
  const e=view.earn,all=sums(),mine=view.firms.filter(m=>m.qty>0),graph=book?.range===span?book.graph:null,due=view.firms.reduce((n,m)=>n+m.dueCents,0)
  const take=keyed(button('Võta dividend välja',()=>act({claim:true}),'','drop'),'claim');take.disabled=!view.firms.some(m=>m.due>0)
  const holding=m=>{
    const t=tally(m.book,m.cents),b=m.book
    return keyed(row({lead:badge(firmOf(m.id)),title:brief(firmOf(m.id)),sub:count(m.qty)+' tk · '+(b.old?'ostuhind '+unsure(b):'keskmiselt '+exact(Math.round(b.cost/b.qty))),
      value:euro(Math.round(t.value/100)),under:el('span','ph-'+tint(t.open),signed(t.open)+' · '+share(t.open,t.cost)),fn:()=>go(m.id)}),'f'+m.id)
  }
  const coins=view.coins.filter(c=>view.hold[c.sym]>0),apart=view.more?profits(view.more):{fund:0,bonds:0}
  return [card(figure('Aktsiate väärtus',euro(Math.round(all.value/100)),null,all.value>0&&chip(share(all.open,all.cost),tint(all.open))),
      graph?curve(graph.values,'ph-line',56):note(book?.range===span?'Graafik algab esimesest ostust.':'Laen graafikut…'),graph&&ends(graph.values),
      segmented(ranges,span,v=>{span=v;draw();look()},{label:'Graafiku aeg'}),graph&&note('Alates '+clock(graph.from)+'. Ostud tõstavad ja müügid langetavad väärtust.')),
    card(heading('Kasum','tasud on sees'),facts(['Praegustelt aktsiatelt',signed(all.open)],['Müüdud aktsiatelt',signed(all.sold)],['Saadud dividendid',signed(all.divi)],apart.fund!==0&&['Turufondilt',signed(apart.fund)],apart.bonds!==0&&['Võlakirjadelt',signed(apart.bonds)]),total('Kokku',signed(all.total+apart.fund+apart.bonds)),
      mine.some(m=>m.book.old)&&note('Osa aktsiaid osteti enne, kui börs tehinguid üles kirjutas. Nende ostuhind on teadmata ja kasum on arvestatud arvele võtmise päeva hinnast.')),
    heading('Osalused',mine.length+' / '+view.firms.length+' firmat'),mine.length?list(...mine.map(holding)):card(note('Sul pole veel aktsiaid.')),
    ...extra.portfolio(),
    heading('Ootel korraldused',view.orders.length+' / '+mostOrders),view.orders.length?list(...view.orders.map(orderRow)):card(note('Oma hinnaga korralduse saad teha firma lehel ostes või müües.')),
    card(heading('Dividend'),facts(['Kogunenud',exact(due)],['Raha läheb',goes()]),take,
      e&&limit('Teenimise piir tunnis',Math.min(e.of,e.of-e.left),e.of,{fmt:euro,sub:'Ühine kogu mängus teenitud rahale, korraga kuni '+euro(e.each).replace(/\s/g,'\u00a0')+'. Mis üle läheb, jääb ootele.'})),
    coins.length&&heading('Mündid','kasumis ei ole'),coins.length&&list(...coins.map(c=>keyed(row({lead:avatar(c.name),title:c.name,sub:count(view.hold[c.sym])+' '+c.sym,value:euro(sellPay(c.supply,view.hold[c.sym],c.pool)),under:'müües praegu',fn:()=>go('coins')}),'c'+c.sym))),
    list(keyed(row({lead:'jobs',title:'Tehingud',sub:'Ostud, müügid ja dividendid',value:'',fn:()=>go('trades')}),'trades'))].filter(Boolean)
}
const sides={buy:['Ost','in'],sell:['Müük','out'],dividend:['Dividend','drop'],start:['Arvele võetud','clock'],gone:['Müük, hind teadmata','out'],bond:['Laenatud','out'],paid:['Tagasi saadud','in'],lost:['Firma ei maksnud','in']},hows={limit:' · oma hinnaga',stop:' · hinna langemisel',ipo:' · uue firma soov'}
function tradesPage(){
  if(!book)return [empty('jobs','Laen tehinguid…')]
  const all=[...book.list,...past?.list||[]],more=past?past.more:book.more
  if(!all.length)return [empty('jobs','Tehinguid veel pole','Siia tulevad ostud, müügid ja dividendid.')]
  const last=all.at(-1).n,older=keyed(button('Näita vanemaid',()=>ask({trades:last})),'older')
  return [list(...all.map(t=>{
    const [what,sign]=sides[t.side],{way,free}=howOf(t.how),fee=t.how==='ipo'?askCost(t.cents,t.qty).fee:t.side==='buy'||t.side==='sell'?trade(t.cents,t.qty,free).fee:0
    return row({lead:sign,title:what+' · '+assetName(t.asset),sub:clock(t.at)+(t.qty&&t.cents?' · '+count(t.qty)+' × '+exact(t.cents):t.qty?' · '+count(t.qty)+' tk':'')+(hows[way]||'')+(fee?' · tasu '+exact(fee):free?' · tasuta':''),
      value:t.side==='start'?exact(-t.sum):t.side==='gone'?'':signed(t.sum),under:t.side==='start'?'ostuhind teadmata':null})
  })),more&&older,note('Alles on viimased 1000 tehingut. Kasumi arvestuses on kõik.')].filter(Boolean)
}
function firm(id){
  const f=firmOf(id),m=quote(id),now=net.now(),t=told.get(id),p=t?[...t.graph[range].slice(0,-1),m.cents]:m.day,up=change(p)
  const since=m.qty>0?Math.min(lag,Math.max(0,now-m.at)/3600e3):0
  const sell=keyed(button('Müü',()=>start({kind:'trade',asset:id,side:'sell',amount:Math.min(10,m.qty-m.held),when:'now',price:''},'sell')),'sell');sell.disabled=m.qty<=m.held
  const b=m.book,all=b&&tally(b,m.cents),waits=view.orders.filter(o=>o.asset===id),alerts=view.alerts.filter(a=>a.asset===id)
  const watch=keyed(button(m.watch?'Ära jälgi':'Jälgi',()=>ask({watch:{asset:id,on:!m.watch}}),'','star'),'watch')
  return [card(row({lead:badge(f),title:f.name,sub:f.motto,value:chip(id)}),figure('Aktsia hind',exact(m.cents),null,chip(percent(up)+' · '+(t&&{7:'nädal',30:'kuu',0:'kõik'}[range]||'24 h'),tint(up))),curve(p,'ph-line',56),
      ends(p),
      segmented(ranges,range,v=>{range=v;draw()},{label:'Graafiku aeg'}),
      actions(keyed(button('Osta',()=>start({kind:'trade',asset:id,side:'buy',amount:10,when:'now',price:''},'buy'),'go'),'buy'),sell)),
    extra.firmCard(id),
    waits.length&&heading('Ootel korraldused'),waits.length&&list(...waits.map(orderRow)),
    card(figure('Sinu osalus',euro(Math.round(m.qty*m.cents/100)),null,chip(count(m.qty)+' aktsiat')),
      b&&(b.qty>0||b.got>0||b.divi>0)&&facts(b.qty>0&&!b.old&&['Keskmine ostuhind',exact(Math.round(b.cost/b.qty))],b.old>0&&['Ostuhind',unsure(b)],b.qty>0&&['Kasum',signed(all.open)+' · '+share(all.open,all.cost)],
        b.got>0&&['Müüdud aktsiatelt',signed(all.sold)],b.divi>0&&['Saadud dividendid',signed(b.divi)]),
      b?.old>0&&note(count(b.old)+' aktsiat osteti enne, kui börs tehinguid üles kirjutas. Nende kasum on arvestatud '+date(b.oldAt)+' hinnast '+exact(b.oldCents)+'.'+(b.qty>b.old?' Kõik aktsiad koos on arvel keskmiselt '+exact(Math.round(b.cost/b.qty))+'.':'')),
      limit('Aktsiaid inimese kohta',m.qty+m.coming,f.most,{sub:'Juurde saad osta veel '+count(f.most-m.qty-m.coming)+'.'+(m.coming?' Ootel ostud on sees.':'')}),
      f.rate>0?facts(['Dividend',rateText(f)],net.now()<turn()&&['Alates '+dayText(turn()),aDay(f.rate)],freeOf(m)>0&&['Tasuta saad müüa',count(freeOf(m))+' aktsiat'],['Kogunenud',exact(m.dueCents)]):facts(['Dividend','ei maksa'],m.dueCents>0&&['Kogunenud lisadividend',exact(m.dueCents)]),
      f.rate>0&&limit('Dividend koguneb kuni '+lag+' h',Math.floor(since),lag,{fmt:h=>h+' h',sub:'Väljavõtmine ja iga tehing alustavad uuesti. Makstakse täiseurod, sendid jäävad alles.'})),
    card(heading('Jälgimine'),actions(watch,keyed(button('Hinnateade',()=>start({kind:'alert',asset:id,price:''},'alert'),'','alerts'),'alert')),
      ...alerts.map(a=>inline(el('span','ph-main',(a.way==='up'?'Teade, kui tõuseb: ':'Teade, kui langeb: ')+exact(a.cents)),keyed(button('Eemalda',()=>ask({unalert:a.n}),'bad'),'a'+a.n)))),
    card(heading('Firmast'),note(f.about),facts(['Valdkond',sectors[f.sector]],['Hind liigub',{rahulik:'rahulikult',keskmine:'keskmiselt',heitlik:'heitlikult'}[f.temper]])),
    card(heading('Tulemused','iga '+quarter/86400e3+' päeva järel'),facts(['Järgmised',dayText(m.next)],t&&['Oodatakse',(t.expect<0?'kahjumit ':'kasumit ')+grand(Math.abs(t.expect))]),
      t?.results.length&&table(['Kvartal','Käive','Kasum','Oodati'],t.results.map(r=>[new Date(r.at).toLocaleDateString('et-EE',{day:'numeric',month:'numeric'}),thousands(r.revenue),thousands(r.profit),thousands(r.expect)])),t?.results.length&&note('Tuhandetes eurodes.')),
    t&&(t.news.length?card(heading('Uudised'),...paper(t.news,now)):card(heading('Uudised'),note('Uudiseid veel pole.')))].filter(Boolean)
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
  const mine=view.own?card(heading('Pumpa oma münti',view.own),note('Telegrami reklaam toob krüptovennad, kes '+coin.pump.minutes+' min jooksul ostavad. '+adText(100)+' Kasum tuleb siis, kui ostavad ka teised mängijad.'),facts(['Reklaam',euro(coin.pump.min)+'–'+euro(coin.pump.max)],['Korraga','1 reklaam'],['Uus münt','pärast dumpi']),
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
  const firm=firmOf(f.asset),isShare=!!firm,most=firm?.most,c=()=>view.coins.find(c=>c.sym===f.asset),mine=isShare&&quote(f.asset),have=isShare?mine.qty-mine.held:view.hold[f.asset]||0
  const waits=isShare&&f.when!=='now',owned=isShare?mine.qty+mine.coming:0 // B2037: an order at a price; what counts towards the limit
  if(!isShare&&!c()||f.side==='sell'&&!have)return null
  const buying=f.side==='buy',out=el('div','app-part');let price=0
  const a=amountField(f,isShare?'Mitu aktsiat':buying?'Mitme euro eest':'Mitu münti',!isShare&&buying)
  const max=()=>!buying?have:isShare?waits?ordered():affordable(firm,price,money(),most-owned):money()
  const ordered=()=>{const c=centsIn(f.price);let n=Math.max(0,Math.min(most-owned,c?Math.floor(money()*100/c):0));while(n>0&&trade(c,n).cost>money())n--;return n}
  const go=keyed(button('',()=>{
    const n=whole(f.amount),o={asset:f.asset}
    if(buying)o.from=from()
    if(waits){o.n=n;o.kind=f.when;o.cents=centsIn(f.price);act({order:o});shut();return}
    if(isShare){o.n=n;o.cents=price;o.price=dealPrice(firm,f.side,price,n)}else o[buying?'euros':'n']=n
    act({[f.side]:o});shut()
  },'go'),'main'),maxStep=['',max]
  const part=isShare||buying?[['+1',a.add(1)],['+10',a.add(10)],['+100',a.add(100)],maxStep]:[['Veerand',()=>Math.floor(have/4)],['Pool',()=>Math.floor(have/2)],['Kõik',()=>have]]
  const st=steps(a.set,...part)
  live=()=>{
    if(isShare)price=quote(f.asset).cents
    const n=whole(f.amount),parts=[];let stop='',text=''
    const cap=()=>buying?limit('Aktsiaid inimese kohta',owned,most,{plus:n,sub:'Juurde saad osta veel '+count(most-owned)+'.'+(mine.coming?' Ootel ostud on sees.':'')}):limit('Müüd oma vabadest aktsiatest',n,have)
    const many=()=>!n?'Mitu aktsiat?':buying?owned+n>most?'Kuni '+count(most)+' aktsiat inimese kohta.':'':n>have?'Vabu aktsiaid on '+count(have)+'.':''
    if(waits){
      const at=centsIn(f.price),t=trade(at,n),now=dealPrice(firm,f.side,price,n||1),there=at&&(buying?now<=at:f.when==='sell'?now>=at:price<=at)
      parts.push(facts([buying?'Ostuhind praegu':'Müügihind praegu',exact(now)]),cap())
      if(at&&n)parts.push(facts([count(n)+' × '+exact(at),exact(t.value)],['Tasu (0,5%, vähemalt €1)',exact(t.fee)]),
        buying?total(from()==='bank'?'Pannakse kõrvale kontolt':'Pannakse kõrvale sularahast',euro(t.cost)):total(f.when==='stop'?'Selle hinnaga tuleks':'Tuleb vähemalt',euro(t.gain)))
      stop=many()||(!at?'Kirjuta hind, näiteks 11,50.':view.orders.length>=mostOrders?'Korraga kuni '+mostOrders+' ootel korraldust.':buying?short(t.cost):f.when==='stop'&&there?'Hind on juba '+exact(at)+' või alla selle.':'')
      if(!stop)parts.push(note(f.when==='stop'?'Müüme kõik korraga, kui hind on '+exact(at)+' või madalam. See hind ei ole garanteeritud: kiire languse korral saad vähem. Mängijate endi tehingud korraldust ei käivita.':
        (there?'Hind juba sobib: '+(buying?'ostame':'müüme')+' kohe. ':(buying?'Ostame':'Müüme')+' kõik korraga, kui see hind on käes. ')+(buying?'Kallimalt ei osta. Kui saab odavamalt, tuleb vahe tagasi.':'Odavamalt ei müü.')),
        note('Töötab ka siis, kui sa ei mängi. '+(buying?'Raha':'Aktsiad')+' on seni kõrval. Tühistada saad igal ajal.'))
      if(!stop&&!buying&&freeOf(quote(f.asset)))parts.push(note('Kui müük toimub enne uusi dividende ('+dayText(turn())+'), on '+count(freeOf(quote(f.asset)))+' aktsiat tasuta.'))
      text=(buying?'Telli ost · ':'Telli müük · ')+count(n)+(at&&n?' · '+euro(buying?t.cost:t.gain):'')
    }else if(isShare){
      const p=dealPrice(firm,f.side,price,n),free=buying?0:Math.min(n,freeOf(quote(f.asset))),t=trade(p,n,free)
      parts.push(cap(),
        facts([count(n)+' × '+exact(p),exact(t.value)],free<n||!n?['Tasu (0,5%, vähemalt €1)',exact(t.fee)]:['Tasu','tasuta'],[buying?'Kokku':'Jääb',exact(Math.max(0,t.value+(buying?t.fee:-t.fee)))]),
        total(buying?from()==='bank'?'Läheb pangakontolt':'Läheb sularahast':'Tuleb '+goes(),euro(buying?t.cost:t.gain)))
      if(free&&free<n)parts.push(note(count(free)+' aktsiat on tasuta, tasu on ainult ülejäänutelt.'))
      stop=many()||(buying?short(t.cost):'')
      text=(buying?'Osta ':'Müü ')+count(n)+' · '+euro(buying?t.cost:t.gain)
      if(!stop)parts.push(note((buying?'Ostuhind on lehe hinnast ('+exact(price)+') veidi kõrgem':'Müügihind on lehe hinnast ('+exact(price)+') veidi madalam')+'. Suur tehing liigutab hinda. Raha liigub täiseurodes. Näidatud hind kehtib kuni '+quoteFor/1000+' s, järsu muutuse järel mitte.'))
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
  const when=isShare&&segmented(buying?[{id:'now',text:'Kohe'},{id:'buy',text:'Kui hind langeb'}]:[{id:'now',text:'Kohe'},{id:'sell',text:'Kui tõuseb'},{id:'stop',text:'Kui langeb'}],f.when,v=>{f.when=v;f.price=v==='now'?'':written(Math.round(quote(f.asset).cents*(v==='sell'?1.05:.95)));draw()},{label:'Millal'})
  const at=waits?priceField(f,buying?'Ostan, kui aktsia maksab kuni':f.when==='sell'?'Müün, kui aktsia eest saab vähemalt':'Müün, kui hind langeb kuni',()=>quote(f.asset).cents):[]
  live()
  const q=c(),ways=[{id:'buy',text:'Ostan'},{id:'sell',text:'Müün'}].filter(o=>o.id==='buy'?!q?.dumped:have>0),sides=segmented(ways,f.side,v=>{f.side=v;f.when='now';f.price='';f.amount=isShare?Math.min(10,v==='sell'?have:10):v==='sell'?have:20;draw()},{label:'Ost või müük'})
  return sheet((ways.length<2?buying?'Osta · ':'Müü · ':'')+(isShare?brief(firm):q.name+' · '+q.sym),shut,...ways.length>1?[sides]:[],...when?[when]:[],waits?field('Mitu aktsiat',a.box):a.box,st,...at,...buying?payer():receiver(),out,go)
}
// A price in euros and cents with steps, for a finger and a gamepad.
const written=c=>(c/100).toFixed(2).replace('.',',')
function priceField(f,name,now){
  const {box:unit,input:i}=euros(name,f.price,{type:'text',inputMode:'decimal',maxLength:9,placeholder:'11,50'});keyed(i,'price')
  const by=k=>()=>{f.price=written(Math.max(1,Math.round((centsIn(f.price)||now())*k)));i.value=f.price;live()}
  i.oninput=()=>{f.price=i.value;live()}
  return [field(name,unit),el('div','ph-steps',...[['−5%',.95],['−1%',.99],['+1%',1.01],['+5%',1.05]].map(([t,k],j)=>keyed(button(t,by(k),'sm'),'price'+j)))]
}
function orderSheet(f){
  const o=view.orders.find(o=>o.n===f.n);if(!o)return null
  const m=quote(o.asset),buying=o.kind==='buy',back=buying?euro(o.held)+(o.place==='bank'?' pangakontole':' rahakotti'):count(o.qty)+' aktsiat'
  return sheet('Ootel korraldus',shut,facts(['Firma',brief(firmOf(o.asset))],[buying?'Ostad':'Müüd',count(o.qty)+' aktsiat'],['Millal',orderWhen(o)],['Hind praegu',exact(m.cents)],['Tehtud',clock(o.at)],[buying?'Raha kõrval':'Aktsiad kõrval',buying?euro(o.held):count(o.qty)]),
    note(o.kind==='stop'?'Kiire languse korral võib müük tulla sellest hinnast odavamalt.':buying?'Kallimalt ei osta.':'Odavamalt ei müü.'),total('Tühistades saad tagasi',back),
    keyed(button('Tühista korraldus',()=>{act({cancel:o.n});shut()},'bad'),'main'))
}
function alertSheet(f){
  const m=quote(f.asset),out=el('div','app-part'),go=keyed(button('Lisa teade',()=>{ask({alert:{asset:f.asset,cents:centsIn(f.price)}});shut()},'go'),'main')
  if(!f.price)f.price=written(m.cents)
  live=()=>{
    const c=centsIn(f.price),now=quote(f.asset).cents,stop=!c?'Kirjuta hind, näiteks 11,50.':c===now?'Vali praegusest erinev hind.':view.alerts.length>=mostAlerts?'Korraga kuni '+mostAlerts+' hinnateadet.':''
    out.replaceChildren(facts(['Hind praegu',exact(now)]),note(stop||'Telefon annab ühe korra teada, kui hind '+(c>now?'tõuseb':'langeb')+' hinnani '+exact(c)+'. Kui sa ei mängi, ootab teade sind.',stop?'bad':''));go.disabled=!!stop
  }
  live()
  return sheet('Hinnateade · '+brief(firmOf(f.asset)),shut,...priceField(f,'Anna teada, kui hind on',()=>quote(f.asset).cents),out,go)
}
function makeSheet(f){
  const name=keyed(input({placeholder:'nt Tõuksimünt',maxLength:20,value:f.name}),'name'),sym=keyed(input({placeholder:'TÕUK',maxLength:5,value:f.sym}),'sym'),out=el('div','app-part')
  const go=keyed(button('Loo münt · '+euro(coin.make),()=>{ask({make:{name:f.name,sym:f.sym,from:from()}});shut()},'go'),'main')
  live=()=>{
    const stop=!validName(f.name)?'Nimi: 3–20 tähte või numbrit.':!validSym(f.sym)?'Sümbol: 3–5 tähte.':firmOf(f.sym)||view.coins.some(c=>c.sym===f.sym)?'Sümbol '+f.sym+' on juba võetud.':short(coin.make)
    out.replaceChildren(facts(['Saad',count(coin.premine)+' münti']),total(from()==='bank'?'Läheb pangakontolt':'Läheb sularahast',euro(coin.make)),...stop?[note(stop,'bad')]:[]);go.disabled=!!stop
  }
  name.oninput=()=>{f.name=name.value;live()};sym.oninput=()=>{f.sym=sym.value.toUpperCase();live()};live()
  return sheet('Loo oma münt',shut,inline(field('Nimi, 3–20 märki',name),field('Sümbol, 3–5 tähte',sym)),...payer(),out,go)
}
// B2248: what the buyers of an advert for n euros put into the pool, told before it is bought.
const adText=n=>euro(n)+' reklaami eest ostavad nad '+euro(Math.floor(n*coin.pump.share))+' eest.'
function pumpSheet(f){
  const c=view.coins.find(c=>c.sym===view.own);if(!c||c.pumping)return null
  const a=amountField(f,'Reklaami hind eurodes',true),out=el('div','app-part'),go=keyed(button('',()=>{ask({pump:whole(f.amount),from:from()});shut()},'go'),'main')
  live=()=>{
    const n=whole(f.amount),stop=n<coin.pump.min||n>coin.pump.max?'Reklaam maksab '+euro(coin.pump.min)+'–'+euro(coin.pump.max)+'.':short(n)
    out.replaceChildren(limit('Ühe reklaami ülempiir',n,coin.pump.max,{fmt:euro}),total(from()==='bank'?'Läheb pangakontolt':'Läheb sularahast',euro(n)),stop?note(stop,'bad'):note('Reklaam jookseb '+coin.pump.minutes+' min, korraga üks. '+adText(n)))
    label(go,'Telli reklaam · '+euro(n));go.disabled=!!stop
  }
  live()
  return sheet('Pumpa '+c.sym,shut,a.box,steps(a.set,['+10',a.add(10)],['+100',a.add(100)],['Kuni '+euro(coin.pump.max),()=>coin.pump.max]),...payer(),out,go)
}
const extra=more({view:()=>view,range:()=>range,told:id=>told.get(id),live:fn=>{live=fn;fn()},ranges:()=>segmented(ranges,range,v=>{range=v;draw()},{label:'Graafiku aeg'}),
  go,start,shut,act,from,money,goes,short,payer,receiver,steps,amountField,count,whole,brief,badge,curve,change,tint,dayText,clock,signed,share,ends})
function draw(){
  if(!box||!open())return
  if(!view){redraw(box,empty('bourse','Laen börsi…'));return}
  live=()=>{}
  const top=form&&{...extra.sheets,trade:tradeSheet,order:orderSheet,alert:alertSheet,make:makeSheet,pump:pumpSheet}[form.kind](form)
  if(!top)form=null
  redraw(box,...page==='coins'?coins():page==='book'?portfolio():page==='trades'?tradesPage():view.more&&extra.pages[page]?extra.pages[page]().filter(Boolean):view.firms.some(m=>m.id===page)?firm(page):market(),...top||[])
}
// What was filled or rung: a word over the city now, a mark on the app until it is opened, and there a card with all of it.
let heard=0
const later=text=>{const l=document.getElementById('loading');if(l&&!l.hidden)setTimeout(later,1000,text);else toast(text)} // not under the loading screen
function news(notes){
  const more=notes.filter(n=>n.n>heard).reverse()
  if(more.length){
    heard=more.at(-1).n
    later(more.length>1?'📈 Börs: '+more.length+' uut teadet':'📈 '+more[0].text)
    fresh=[...more.slice().reverse(),...fresh].slice(0,20)
  }
  if(open()&&fresh.length)ask({seen:heard})
  phoneApp.mark('bourse',open()?0:fresh.length)
}
function got(m){
  if(m.view)view=m.view
  if(m.book){if(m.book.range===span)book=m.book;if(past&&book?.list.at(-1)?.n!==past.from)past=null}
  if(m.trades&&book)past={from:book.list.at(-1)?.n,list:[...past?.list||[],...m.trades.list],more:m.trades.more}
  if(m.notes||m.view)news(m.notes||m.view.notes)
  if(m.notes&&!m.view){if(open()&&!form)look();return}
  if(m.firm?.graph){told.set(m.firm.id,m.firm);const q=view&&quote(m.firm.id);if(q)q.cents=m.firm.graph[1].at(-1)}
  if(m.prices&&view?.more&&m.prices[fundId]){const u=view.more.fund;u.cents=u.day[u.day.length-1]=m.prices[fundId]}
  if(m.prices&&view)for(const f of view.firms)if(m.prices[f.id])f.cents=f.day[f.day.length-1]=m.prices[f.id]
  if(m.coins&&view)view={...view,coins:[...m.coins,...view.coins.filter(c=>view.hold[c.sym]&&!m.coins.some(n=>n.sym===c.sym))]}
  if(m.error)toast(m.error)
  else if(m.text)toast(m.text)
  if(m.dump&&!m.view)toast('💣 '+m.dump.by+' dumpis oma mündi '+m.dump.name+' ('+m.dump.sym+') ja võttis '+euro(m.dump.pay)+'!')
  if(form&&box.querySelector('input:focus'))live();else draw()
}
let up=false // the app is the one on the screen
onSetup(()=>{
  ({box}=mount('bourse','Börs'))
  phoneApp.addApp('bourse',{title:'Börs',page:()=>titles[page]?titles[page]:page==='coins'?'Krüptomündid':page==='book'?'Portfell':page==='trades'?'Tehingud':firmOf(page)?brief(firmOf(page)):'',el:box,show:on=>{if(on){draw();phoneApp.mark('bourse',0);look()}else if(up){page='market';trail=[];form=null;fresh=[]}up=on},
    back(){if(form){shut();return true}if(page==='market')return false;const was=page,key=firmOf(was)?'f'+was:was;show(trail.pop()||'market',key);box.querySelector('[data-key="'+key+'"]')?.scrollIntoView({block:'center'});return true}})
  net.onInvest=got
  setInterval(()=>{if(open()&&view&&form)ask({prices:true})},8000) // the sheet's price stays the server's
  // The market, the dividends, the limits and the coins; on a firm's page in turn with its graph and news.
  let turn=0
  setInterval(()=>{if(open()&&!form){if(graphOf(page)&&turn++%2)ask({firm:graphOf(page)});else look()}},15000)
})
