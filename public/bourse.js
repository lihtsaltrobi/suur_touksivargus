// B1569: the phone's Börs (invest-rules.js, server/invest.mjs). Kraanivee AS with its live price and the dividend
// so far, and the players' coins: buy, sell, make your own, pump it with Telegram adverts and dump it. The server
// keeps everything; this only asks and draws.
import {share,coin,euro,priceCents} from './invest-rules.js'
import {toast} from './hud.js'
import {onSetup,net,phoneApp} from './game.js'

const tag=(t,cls,text)=>{const e=document.createElement(t);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
let box,view=null,busy=0
const open=()=>phoneApp.open&&phoneApp.app==='bourse'
const ask=o=>{busy=performance.now();net.send({invest:o})}
function button(text,fn,cls){const b=tag('button',cls||'',text);b.type='button';b.onclick=fn;return b}
function amount(ph,value){const i=tag('input');i.type='number';i.min='1';i.step='1';i.placeholder=ph;if(value)i.value=value;i.inputMode='numeric';return i}
function draw(){
  if(!box||!open())return
  if(!view){box.replaceChildren(tag('p','sys','Laen börsi…'));return}
  const s=view.share,price=priceCents(net.now())
  const top=tag('section','stock')
  top.append(tag('h4','',share.name+' · '+share.id),tag('small','',share.motto),
    tag('p','',`Hind ${euro(price/100)} · sul ${s.qty} aktsiat (${euro(s.qty*price/100)})`),
    tag('p','',`Dividend 0,4% tunnis · kogunenud ${euro(s.due)}`))
  const n=amount('Mitu aktsiat',10)
  top.append(n,button('Osta',()=>ask({buy:{asset:share.id,n:+n.value}})),button('Müü',()=>ask({sell:{asset:share.id,n:+n.value}})),
    button('💧 Võta dividend',()=>ask({claim:true})))
  const list=tag('section','coins')
  list.append(tag('h4','','🪙 Krüptomündid'))
  if(!view.coins.length)list.append(tag('p','sys','Münte veel pole. Tee esimene!'))
  for(const c of view.coins){
    const have=view.hold[c.sym]||0,li=tag('div','coin')
    li.append(tag('b','',`${c.name} (${c.sym})${c.dumped?' · 💀 DUMPITUD':c.pumping?' · 🚀 PUMP':''}`),
      tag('small','',`looja ${c.by} · hind ${euro(c.price)} · kogum ${euro(c.pool)}${have?' · sul '+have.toLocaleString('et-EE'):''}`))
    if(!c.dumped){const e=amount('€',20);li.append(e,button('Osta €',()=>ask({buy:{asset:c.sym,euros:+e.value}})))}
    if(have)li.append(button(c.sym===view.own?'💣 Dumpi kõik':'Müü kõik',()=>ask({sell:{asset:c.sym,n:have}})))
    list.append(li)
  }
  const mine=tag('section','mine')
  if(view.own){
    const e=amount('€'+coin.pump.min+'–'+coin.pump.max,100)
    mine.append(tag('h4','','📣 Pumpa oma münti '+view.own),tag('small','','Telegrami reklaam toob krüptovennad, kes '+coin.pump.minutes+' min jooksul ostavad.'),e,button('Pumpa',()=>ask({pump:+e.value})))
  }else{
    const name=tag('input');name.placeholder='Mündi nimi, nt Tõuksimünt';name.maxLength=20
    const sym=tag('input');sym.placeholder='Sümbol, nt TÕUK';sym.maxLength=5
    mine.append(tag('h4','','✨ Loo oma münt · €'+coin.make),tag('small','','Saad '+coin.premine.toLocaleString('et-EE')+' münti. Hind tõuseb iga ostuga. Kui dumpid, võtad kogumist ostjate raha.'),
      name,sym,button('Loo',()=>ask({make:{name:name.value,sym:sym.value.toUpperCase()}})))
  }
  box.replaceChildren(top,list,mine)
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
  const b=tag('button','','📈 Börs');b.dataset.app='bourse';b.setAttribute('aria-pressed','false');b.title='Börs'
  document.getElementById('phoneApps').append(b)
  box=tag('div','app');box.id='bourseApp';box.lang='et';box.hidden=true
  document.getElementById('contacts').before(box)
  phoneApp.addApp('bourse',{title:'Börs',el:box,show:on=>{if(on){draw();ask({view:true})}}})
  net.onInvest=got
  // The price and the dividend move by the minute.
  setInterval(()=>{if(open()&&performance.now()-busy>800&&!box.contains(document.activeElement))draw()},15000)
})
