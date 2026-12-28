// B1569: the phone's Börs (invest-rules.js, server/invest.mjs). Kraanivee AS with its live price and the dividend
// so far, and the players' coins: buy, sell, make your own, pump it with Telegram adverts and dump it. The server
// keeps everything; this only asks and draws.
import {share,coin,euro,priceCents,trade,exact} from './invest-rules.js'
import {bankOf} from './bank-rules.js'
import {purse} from './purse.js'
import {toast} from './hud.js'
import {el,mount,button,label,actions,number,euros,input,field,inline,segmented,card,heading,figure,facts,note,chip,row,avatar,empty} from './phone-ui.js'
import {onSetup,net,phoneApp} from './game.js'

let box,view=null,busy=0,wanted=10,quote=()=>{},picked=''
// B2027: what pays for a buy, a new coin and its adverts: the account while it has money, else the pocket, until the player
// picks. Sales and dividends go to the account, or to the pocket of who has none (server/invest.mjs).
const account=()=>{const a=purse.account();return bankOf(a.bank)?a:null}
const from=()=>{const a=account();return a?picked||(a.balance>0?'bank':'cash'):'cash'}
const open=()=>phoneApp.open&&phoneApp.app==='bourse'
const ask=o=>{busy=performance.now();net.send({invest:o})}
// The share's last 24 hours as a line, and how much it moved. The price is a function of the clock, so nothing is stored.
function trend(now,price){
  const n=48,p=Array.from({length:n+1},(_,i)=>priceCents(now-(n-i)*1800e3)),low=Math.min(...p),span=Math.max(...p)-low||1
  const line='M'+p.map((v,i)=>(i/n*100).toFixed(1)+' '+(52-(v-low)/span*48).toFixed(1)).join('L')
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('class','ph-line');svg.setAttribute('viewBox','0 0 100 56');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true')
  svg.innerHTML=`<path d="${line}L100 56L0 56z"/><path d="${line}"/>` // numbers only
  const up=(price/p[0]-1)*100
  return {svg,up,text:(up<0?'−':'+')+Math.abs(up).toFixed(1).replace('.',',')+'% · 24 h'}
}
const count=n=>n.toLocaleString('et-EE')
function draw(){
  if(!box||!open())return
  if(!view){box.replaceChildren(empty('bourse','Laen börsi…'));return}
  const s=view.share,now=net.now(),price=priceCents(now),t=trend(now,price)
  // B2029: what the trade moves, by the buttons, before it is made: the value, the fee and the whole euros of a buy and
  // of a sale. The buttons send the moment of this price (at), so the server trades at what is written here.
  const n=number('Mitu aktsiat',wanted),sums=el('div');let at
  const buy=button('Osta',()=>ask({buy:{asset:share.id,n:+n.value,at,from:from()}}),'go'),sell=button('Müü',()=>ask({sell:{asset:share.id,n:+n.value,at}}))
  quote=()=>{
    at=net.now()
    const q=+n.value,ok=Number.isSafeInteger(q)&&q>0,c=priceCents(at),o=trade(c,ok?q:0)
    label(buy,ok?'Osta · '+euro(o.cost):'Osta');label(sell,ok?'Müü · '+euro(o.gain):'Müü')
    sums.replaceChildren(ok?facts([count(q)+' × '+exact(c),exact(o.value)],['Tasu (0,5%, vähemalt €1)',exact(o.fee)],
      [from()==='bank'?'Ostes läheb pangakontolt':'Ostes läheb sularahast',exact(o.value+o.fee)+' → '+euro(o.cost)],[account()?'Müües tuleb pangakontole':'Müües tuleb rahakotti',exact(Math.max(0,o.value-o.fee))+' → '+euro(o.gain)]):note('Mitu aktsiat?'))
  }
  n.oninput=()=>{wanted=n.value;quote()};quote()
  const a=account(),pay=card(heading('Millega maksad'),
    a?segmented([{id:'bank',text:'Pangakonto',sub:euro(a.balance)},{id:'cash',text:'Sularaha',sub:euro(purse.cash)}],from(),k=>{picked=k;draw()},{label:'Millega maksad'}):note('Sularahaga · '+euro(purse.cash)),
    note(a?'Müügi ja dividendi raha läheb alati pangakontole.':'Sul pole pangakontot: müügi ja dividendi raha läheb rahakotti. Konto saad avada sularahaautomaadis.'))
  const top=card(row({lead:'drop',title:share.name,sub:share.motto,value:chip(share.id)}),
    figure('Hind',euro(price/100),null,chip(t.text,t.up<0?'bad':'good')),t.svg,
    facts(['Sul on',count(s.qty)+' aktsiat · '+euro(Math.round(s.qty*price/100))],['Dividend','0,4% tunnis'],['Kogunenud',euro(s.due)]),
    n,actions(buy,sell),sums,note('Raha liigub täiseurodes: ostes ümardatakse üles, müües alla.'),
    button('Võta dividend',()=>ask({claim:true}),'','drop'))
  const coins=view.coins.map(c=>{
    const have=view.hold[c.sym]||0,acts=[]
    if(!c.dumped){const e=euros('Summa eurodes',20);acts.push(e.box,button('Osta',()=>ask({buy:{asset:c.sym,euros:+e.input.value,from:from()}}),'go'))}
    if(have)acts.push(button(c.sym===view.own?'Dumpi kõik':'Müü kõik',()=>ask({sell:{asset:c.sym,n:have}}),c.sym===view.own?'bad':''))
    return card(row({lead:avatar(c.name),title:c.name,sub:c.sym+' · looja '+c.by,value:euro(c.price),under:'kogum '+euro(c.pool)}),
      (c.dumped||c.pumping||have>0)&&el('div','ph-chips',c.dumped?chip('Dumpitud','bad'):c.pumping&&chip('Pump käib','good'),have>0&&chip('Sul on '+count(have))),
      acts.length>0&&inline(...acts))
  })
  if(!coins.length)coins.push(card(empty('coin','Münte veel pole','Tee esimene!')))
  let mine
  if(view.own){
    const e=euros('Reklaami hind eurodes',100,{placeholder:coin.pump.min+'–'+coin.pump.max})
    mine=card(heading('Pumpa oma münti',view.own),note('Telegrami reklaam toob krüptovennad, kes '+coin.pump.minutes+' min jooksul ostavad.'),
      inline(e.box,button('Pumpa',()=>ask({pump:+e.input.value,from:from()}),'go')))
  }else{
    const name=input({placeholder:'nt Tõuksimünt',maxLength:20}),sym=input({placeholder:'TÕUK',maxLength:5})
    mine=card(heading('Loo oma münt','€'+coin.make),note('Saad '+count(coin.premine)+' münti. Hind tõuseb iga ostuga. Kui dumpid, võtad kogumist ostjate raha.'),
      inline(field('Mündi nimi',name),field('Sümbol',sym)),button('Loo münt',()=>ask({make:{name:name.value,sym:sym.value.toUpperCase(),from:from()}}),'go'))
  }
  box.replaceChildren(pay,top,heading('Krüptomündid'),...coins,mine)
}
function got(m){
  if(m.view)view=m.view
  if(m.coins&&view)view={...view,coins:m.coins}
  if(m.error)toast(m.error)
  else if(m.text)toast(m.text)
  if(m.dump&&!m.view)toast('💣 '+m.dump.by+' dumpis oma mündi '+m.dump.name+' ('+m.dump.sym+') ja võttis '+euro(m.dump.pay)+'!')
  draw()
}
onSetup(()=>{
  ({box}=mount('bourse','Börs'))
  phoneApp.addApp('bourse',{title:'Börs',el:box,show:on=>{if(on){draw();ask({view:true})}}})
  net.onInvest=got
  setInterval(()=>{if(open()&&view)quote()},5000) // also while the count is being typed: a price is good for half a minute
  // The price and the dividend move by the minute.
  setInterval(()=>{if(open()&&performance.now()-busy>800&&!box.contains(document.activeElement))draw()},15000)
})
