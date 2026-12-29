// B2089: homes let out, on the page: what the server tells about them ({rent:{…}}, server/msg/rent.mjs), the acts one asks for, and their
// line in the app "Äri" (business.js), which leads to Uksematt (rent-page.js), where all of it is done. The rules are in rent-rules.js; what
// is seen in a home is in rent-room.js. The page only asks; an act carries a mark of its own, kept until it is answered and sent again
// after a break in the line, so that it counts once.
import {fresh,roomsOf} from './rent-rules.js'
import {events,why} from './rent-lines.js'
import {say} from './business-rules.js'
import {byId,starterHome} from './plugins/maakler/rules.js'
import {others,cardPays} from './business.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onSetup,onUi,testApi,p,w,net,phoneApp} from './game.js'

export let view=null
export const changed=[] // fn() when the state is new
export const now=()=>net.now(),sofa='diivan'
export const of=id=>view?.homes.find(h=>h.id===id)||null
export const placeName=id=>id===sofa?'sõbra diivan':id==='korter'?starterHome.title:byId[id]?.title||''
let gotOn=null,asked=0,tries=0,waiting=null
// Asks once a connection, again if unanswered; a server without businesses never answers.
export function load(force){
  if(!net?.online||!force&&(gotOn===net.id||now()<asked||tries>4))return
  asked=now()+5000;tries++;net.send({rent:{view:true}})
}
const mark=()=>'r'+Math.random().toString(36).slice(2,10)+Date.now().toString(36)
export const busy=()=>!!waiting
const told=()=>{for(const f of changed)f()}
export function send(op,o={},then){
  if(!net?.online)return toast('Pole ühendust')
  if(waiting&&now()<waiting.until)return
  waiting={o:{op,key:mark(),...o},until:now()+4000,tries:0,then};net.send({rent:waiting.o});told()
}
// What costs n euros: by card when that is the way and the till has too little.
export const pays=n=>view&&view.till>=n*100?{}:cardPays(n)?{card:true}:{}
export const knock=id=>net?.online?net.send({rent:{knock:id}}):toast('Pole ühendust')
function again(){
  if(!waiting||now()<waiting.until||!net.online)return
  if(++waiting.tries>3){waiting=null;toast('Server ei vasta');return told()}
  waiting.until=now()+4000;net.send({rent:waiting.o})
}
const said={fix:()=>'Tuba on korras',list:()=>'Kodu on portaalis. Vaata, kes tulevad.',rent:()=>'Uus üür on kuulutuses',unlist:()=>'Kuulutus on maas',let:m=>(of(m.home)?.tenant?.first||'Üürnik')+' kolis sisse',end:()=>'Leping on üles öeldud',
  sale:()=>'Kodu on müügis. Pakkumised tulevad iga kaheksa tunni tagant.',sell:m=>'Müüdud · €'+m.got.toLocaleString('et-EE')+(m.gain?' · sellest €'+m.gain.toLocaleString('et-EE')+' on kassas':''),
  live:m=>'Sa elad nüüd siin: '+placeName(m.to),take:m=>'€'+m.n+' on sinu käes'}
const news={left:h=>[(h.last?.first||'Üürnik')+' kolis välja',(why[h.last?.why]||why.aeg)+' · '+byId[h.id].title],...Object.fromEntries(Object.keys(events).map(k=>[k,h=>[events[k].title,(h.tenant?.first||'Üürnik')+' ootab vastust · '+byId[h.id].title]]))}
let welcome=null // the room (rent-room.js) takes one in
export const onIn=f=>{welcome=f}
function receive(m){
  const mine=waiting&&(m.did===waiting.o.op||m.error)
  if(m.view){view=m.view;gotOn=net.id;tries=0}
  if(m.error)toast(m.error)
  if(m.did){sound.ping();if(said[m.did])toast(said[m.did](m))}
  if(m.news&&news[m.news]&&of(m.home)){const [a,b]=news[m.news](of(m.home));if(!w.rentVisit?.()){sound.ping();toast(a+' · '+b)}phoneApp?.mark('uksematt',1)}
  if(mine||waiting&&m.view&&!m.news&&!m.did&&waiting.tries){const f=waiting.then;waiting=null;if(!m.error)f?.(m)}
  if(m.in)welcome?.(m.in)
  told()
}
// The rooms of a home as they are now, for the walls (plugins/home/wear.js); of a home that is not one's own, as it is sold.
export const wearOf=l=>!view||!l?null:(of(l.id)?.rooms||fresh(l).rooms).map((r,i)=>({...roomsOf(l)[i],c:r.c,q:r.q}))
export const letTo=id=>of(id)?.tenant||null

// One line in "Äri": all one's homes together; it opens Uksematt.
const calls=h=>h.tenant?.ev||h.mode==='list'&&h.people.length||h.last
others.push({id:'rent',name:'Üürikodud',on:()=>!!view,mine:()=>false,go(){if(!phoneApp.open)phoneApp.toggle();phoneApp.use('uksematt');w.rentPage?.()},back(){},key:()=>'',draw:()=>[],
  brief(){
    const let_=view.homes.filter(h=>h.tenant),list=view.homes.filter(h=>h.mode==='list'),call=view.homes.some(calls)
    if(!let_.length&&!list.length&&view.till<=0)return {price:0,where:view.homes.length>1?'Sul on kodu, kus keegi ei ela':'Osta kodu, tee korda ja anna üürile'}
    return {name:'Üürikodud',line:let_.length?let_.length+(let_.length===1?' kodus elab üürnik':' kodus elavad üürnikud'):list.length?'Ootab üürnikku':'Praegu ei ela seal keegi',till:view.till,call}
  }})
onSetup(()=>{net.onRent=receive;w.rentWear=wearOf})
let next=0,fresh_=0
onUi(620.95,()=>{
  const t=performance.now();if(t<next)return;next=t+1000
  load();again()
  // What the clock has brought meanwhile, while somebody looks at it.
  if(view&&t>fresh_&&!waiting&&(phoneApp?.open&&phoneApp.app==='uksematt'||p.room==='maakler')){fresh_=t+20000;load(true)}
})
testApi({rent:{get view(){return view},send,load,knock,of,get waiting(){return waiting},say}})
