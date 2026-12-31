// B1564: selling Lapitalu's produce (farm-trade-rules.js; the server judges and keeps the counts, server/farm-trade.mjs).
// At the Talutoodang stall in Balti Jaama Turg's courtyard E shows today's price list and sells what you grew for cash;
// at Lapitalu each plot set has a farm stall (talu lett) beside its post: E at your own puts produce on it or takes it
// back, E at another's buys from it, and the money goes to its holder even when they are offline. What you can sell is
// what the farm gave you (the server's count) and what you still have in the pantry (sahver) or the stores (varud).
import {T,group,box,orb,sign,dispose} from './art.js'
import {joinSigns} from './prims-art.js'
import {offer} from './laid-out.js'
import {produce,items,stallAt,stallSpot,stallNear,stallWorld,market,marketReach,askFor,euro,dayCap,policyOf} from './farm-trade-rules.js'
import {sets,local,middle} from './farm-rules.js'
import {seasons} from './season.js'
import {lapitalu as farm} from './farm.js'
import {stock,amount,take,refresh} from './pantry.js'
import {varud,save as saveVarud} from './cotton.js'
import {most} from './bake-rules.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {G,onPrompt,onFrame,testApi,ask,p,w,net,ui,stats,distance,afar} from './game.js'
import {releaseMouse} from './input.js'

mapMarks.push({x:market.x,z:market.z,color:0x3f5d2a,icon:'T',label:market.name+' · müü talukaupa'})

let view=null,asked=0,pending=0,last={},root=null
const drawn=[]
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry

// ---- What this player holds: the pantry or the stores, and the server's count of farm produce.
const mineHere=k=>produce[k].store==='varud'?varud().have[k]||0:amount(k)
function addHere(k,n){
  if(produce[k].store!=='varud')return stock(k,n)
  const v=varud();v.have[k]=Math.min(most,(v.have[k]||0)+n);saveVarud();refresh();return true
}
export function takeHere(k,n){
  if(produce[k].store!=='varud')return take(k,n)
  const v=varud();v.have[k]=Math.max(0,(v.have[k]||0)-n);if(!v.have[k])delete v.have[k];saveVarud();refresh();return true
}
const sellable=k=>Math.min(mineHere(k),view?.have?.[k]||0)
const priceOf=k=>view?.prices?.find(q=>q.k===k)?.price??produce[k].base
const stallOf=i=>view?.stalls?.[i]||[]

// ---- Talking to the server: the answers come on the farm's channel (farm.js) as {trade:{…}}.
function look(force){
  if(!net.online||(!force&&net.now()<asked))return
  asked=net.now()+10000;net.send({farm:{trade:{view:true}}})
}
function send(o){
  if(net.now()<pending)return
  pending=net.now()+2500;sound.blip()
  net.send({farm:{trade:o}})
}
function receive(m){
  const t=m.trade
  if(!t||typeof t!=='object')return
  if(Array.isArray(t.prices))view={...view,...t}
  else if(Array.isArray(t.stalls))view={...view,stalls:t.stalls}
  if(t.prices||t.error)pending=0
  if(t.error){last.error=t.error;toast(t.error)}
  const nm=k=>produce[k]?.name.toLowerCase()||k
  if(t.gave){addHere(t.gave.k,t.gave.n);toast('+'+t.gave.n+' '+nm(t.gave.k))}
  if(t.sold){
    last.sold=t.sold;takeHere(t.sold.k,t.sold.n);sound.ping()
    toast('Müüsid '+t.sold.n+' × '+nm(t.sold.k)+' · +€'+t.sold.paid+' · hind nüüd '+euro(t.sold.after))
  }
  if(t.put){last.put=t.put;takeHere(t.put.k,t.put.n);toast(t.put.n+' × '+nm(t.put.k)+' letile · €'+t.put.price+' tükk')}
  if(t.back){addHere(t.back.k,t.back.n);toast(t.back.n+' × '+nm(t.back.k)+' tagasi '+(produce[t.back.k].store==='varud'?'varudesse':'sahvrisse'))}
  if(t.bought){last.bought=t.bought;addHere(t.bought.k,t.bought.n);sound.ping();toast('Ostsid '+t.bought.n+' × '+nm(t.bought.k)+' · €'+t.bought.paid)}
  if(t.sale){last.sale=t.sale;sound.ping();toast(t.sale.by+' ostis su letilt '+t.sale.n+' × '+nm(t.sale.k)+' · +€'+t.sale.paid)}
  if(root)show()
}
farm.hear.push(m=>{if(m.trade)receive(m)})

// ---- The market: today's prices and a button per item you have.
function priceTable(){
  const d=document.createElement('div'),pol=view?.policy||policyOf(null)
  d.innerHTML='<p>Hinnad täna ('+(seasons[view?.season]||'')+'): rohkem kaupa turul, odavam hind; turg ostab sinult kuni €'+dayCap+
    ' päevas (täna veel €'+(view?.left??dayCap)+').</p><p><small>'+pol.text+'</small></p><table style="width:100%;font-size:13px">'+
    (view?.prices||[]).map(q=>'<tr><td>'+q.name+'</td><td>'+euro(q.price)+' / '+q.unit+'</td><td><small>'+(q.price<q.base?'turul palju':'')+
      '</small></td><td>sul '+sellable(q.k)+'</td></tr>').join('')+'</table>'
  return d
}
function marketMenu(){
  releaseMouse()
  if(!view){look(true);return toast('Hinnad tulevad…')}
  const list=items.filter(k=>sellable(k)>0)
  ui.choose(market.name,priceTable(),[
    ...list.map(k=>{const n=sellable(k);return ['Müü '+n+' × '+produce[k].name.toLowerCase()+' · '+euro(priceOf(k))+' tükk',()=>send({sell:k,n})]}),
    ...list.length?[]:[['Sul pole talukaupa · kasvata Lapitalus',()=>{},true]],
    ['Sulge',()=>{}],
  ])
}

// ---- The farm stalls: a little counter beside each post, the goods on it as boxes and the price board.
const wood=0x8b6a43,colors={kartulid:0xc8a46a,porgandid:0xe8781e,kapsas:0xc9e3a0,tomatid:0xd8342b,kurgid:0x3f7a2a,piim:0xf2f2ec,munad:0xf1e2c4,vill:0xeeeeea}
function build(base){
  const g=group(base,0,0,0);g.name='Letid'
  for(let i=0;i<sets;i++){
    const s=stallAt(i),o=group(g,s.x,0,s.z);o.name='Lett'+i
    box(o,wood,0,.45,0,s.w,.9,s.d)
    for(const x of [-1,1])box(o,wood,x*s.w/2,.95,s.d/2-.05,.06,1.9,.06)
    box(o,0xb43c2e,0,1.9,.1,s.w+.2,.06,s.d+.3)
  }
  return g
}
const heapAt=j=>-.38+j*.25
let boards=null
function show(){
  let fresh=false
  for(let i=0;i<sets;i++){
    const rows=stallOf(i),key=(farm.setName(i)||'')+JSON.stringify(rows)
    if(drawn[i]===key)continue
    drawn[i]=key;fresh=true
    const o=root.getObjectByName('Lett'+i)
    o.getObjectByName('Kaup')&&dispose(o.getObjectByName('Kaup'))
    const g=group(o,0,0,0);g.name='Kaup'
    rows.forEach((r,j)=>{const x=heapAt(j);for(let h=0;h<Math.min(3,r.n);h++)orb(g,colors[r.k]||0xffffff,x,.98+h*.09,-.05,.16,.1,.16)})
  }
  if(!fresh)return
  // The price boards of all four, in one draw (B2318).
  if(boards)dispose(boards)
  boards=group(root,0,0,0);boards.name='Hinnad'
  for(let i=0;i<sets;i++){
    const rows=stallOf(i),s=stallAt(i),words=rows.length?rows.map(r=>produce[r.k].name+' €'+r.price).join(' · '):'Talu lett'
    sign(boards,words,s.x,1.55,s.z-.33,1.4,.24,'#3f5d2a','#f4ffe8').rotation.y=Math.PI
  }
  joinSigns(boards)
}
function ownMenu(i){
  releaseMouse()
  const rows=stallOf(i),list=items.filter(k=>sellable(k)>0)
  ui.choose('Sinu talu lett','Pane kaup letile, teised mängijad ostavad seda sinu hinnaga ka siis, kui sa pole mängus. Hind on turu hind ülespoole ümardatud.',[
    ...list.map(k=>{const n=sellable(k),price=askFor(k,priceOf(k));return ['Pane letile '+n+' × '+produce[k].name.toLowerCase()+' · €'+price+' tükk',()=>send({put:k,n,price})]}),
    ...rows.map(r=>['Võta tagasi '+r.n+' × '+produce[r.k].name.toLowerCase(),()=>send({back:r.k})]),
    ...list.length||rows.length?[]:[['Sul pole talukaupa',()=>{},true]],
    ['Sulge',()=>{}],
  ],{here:true})
}
// B1967: each heap on the counter is what E buys (laid-out.js).
const spot=new T.Vector3()
function buyAt(i){
  const rows=stallOf(i),lett=root.getObjectByName('Lett'+i)
  if(!rows.length)return ask('E',farm.setName(i)+' talu lett · tühi',()=>toast('Lett on praegu tühi.'))
  return offer('lett'+i,ask,()=>stallOf(i).map((r,j)=>{
    const {x,y,z}=lett.localToWorld(spot.set(heapAt(j),1,-.05)),poor=stats.money<r.price
    return {id:r.k,name:produce[r.k].name+' · €'+r.price,line:poor?'raha ei jätku':'letil '+r.n,off:poor,costs:true,at:{x,y,z},run:()=>send({buy:r.k,slot:i,n:1})}
  }),{title:(farm.setName(i)||'Talu')+' lett',text:'Raha läheb leti omanikule.'})
}

onFrame(487.8,()=>{
  const base=farm.root
  if(base?.visible){
    root??=build(base)
    if(distance(middle)<60)look()
    if(performance.now()-(root.userData.at||0)>1000){root.userData.at=performance.now();show()}
  }else if(p.room==='city'&&distance(market)<40)look()
  else return afar(distance(market),40)
})
onPrompt(259.59,()=>{
  if(!free())return false
  if(distance(market)<marketReach)return ask('E','Talutoodang · müü talukaupa',marketMenu)
  if(!root||!farm.view||distance(middle)>30)return false
  const i=stallNear(local(p))
  if(i<0)return false
  const rows=stallOf(i)
  if(i===farm.mine)return ask('E','Sinu talu lett'+(rows.length?' · '+rows.map(r=>r.n+' '+produce[r.k].name.toLowerCase()).join(', '):' · pane kaup letile'),()=>ownMenu(i))
  if(!farm.setName(i))return ask('E','Vaba lapi lett',()=>{})
  return buyAt(i)
})

// Test hooks: the spots, the trade view as the client has it, the steps without the menus, produce on a test server.
testApi({trade:{market:()=>({x:market.x,z:market.z}),stall:i=>stallWorld(i),get view(){return view},get last(){return last},
  get cash(){return stats.money},have:k=>({here:mineHere(k),server:view?.have?.[k]||0,sellable:sellable(k)}),price:k=>priceOf(k),
  prompt:()=>G.action?.label,look:()=>look(true),give:(k,n)=>{pending=0;send({test:{k,n}})},sell:(k,n)=>{pending=0;send({sell:k,n})},
  put:(k,n,price)=>{pending=0;send({put:k,n,price})},back:k=>{pending=0;send({back:k})},buy:(slot,k,n=1)=>{pending=0;send({buy:k,slot,n})},
  get built(){return !!root}}})
