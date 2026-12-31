// B2072: talking with the broker, in the agency and while a home is shown: what one looks for and the money there is for it, three
// homes that fit, a home's neighbours, state and story, and the haggling. Every step is a question in the world (question.js):
// short, answered with a key, a finger or the gamepad, and left by walking off. The server decides the price
// (server/msg/haggle.mjs); the rules and all the lines are in broker-rules.js.
import * as R from './broker-rules.js'
import {listings,byId,agency} from './plugins/maakler/rules.js'
import {waits,broker} from './showing-rules.js'
import {agree,booking} from './showing.js'
import {toast} from './hud.js'
import {onSetup,onUi,testApi,ui,w,net,stats} from './game.js'
import {funds} from './pay-rules.js'
import {costText} from './costs-rules.js' // B2254

const eur=n=>'€'+n.toLocaleString('et-EE')
let deals={},got=null,asked=0,asking=null,met=0
const heard=[]
export const onDeals=f=>heard.push(f)
export const dealOf=id=>{const d=deals[id];return d&&net?.now()<d.until?d:null}
export const priceOf=id=>dealOf(id)?.price??byId[id].price
const say=(text,answers,who)=>ui.choose(broker.name,text,answers,who?{who}:{})
export function greet(who,open){
  say(R.hello[met++%R.hello.length],[
    ['Näita kuulutusi',open],
    ['Soovita mulle kodu',()=>wish(who)],
    ...booking()?[['Räägime kodust, mida vaatama lähen',()=>about(booking().id,who)]]:[],
    ['Ma vaatan niisama ringi',()=>{}]],who)
}
const wish=who=>say(R.seek,R.wishes.map(q=>[q.text,()=>budget(q.id,who)]),who)
function budget(id,who){
  const mine=funds(stats),steps=[500,1500,3000,12000].filter(n=>n!==mine)
  say(R.budget,[['Kõik, mis mul on: '+eur(mine),()=>homes(id,mine,who)],...steps.map(n=>['Kuni '+eur(n),()=>homes(id,n,who)])],who)
}
function homes(id,money,who){
  const r=R.recommend(listings,id,money)
  say(r.over?R.poor:R.found,[...r.homes.map(l=>[l.title+' · '+l.city+' · '+eur(priceOf(l.id)),()=>about(l.id,who)]),['Otsin midagi muud',()=>wish(who)]],who)
}
export function about(id,who,line=R.about){
  const l=byId[id],owned=w.estateOwned?.(id),here=w.showTour?.()===id
  say(line,[
    ...R.questions.map(q=>[q.text,()=>about(id,who,R.answer(l,q.id))]),
    ...owned?[]:[[dealOf(id)?'Ostan kokkulepitud hinnaga · '+eur(priceOf(id)):'Räägime hinnast · '+eur(l.price),()=>dealOf(id)?buy(l,who):price(l,who)]],
    ...here||owned?[]:[['Tahan seda vaadata',()=>say(R.time,waits.map(q=>[q.text,()=>agree(id,q.id)]),who)]],
    ['Näita kuulutust',()=>w.estateLook?.(id)]],who)
}
function buy(l,who){
  const n=priceOf(l.id)
  say(R.reply(n<l.price?'deal':'full',l),[['Ostan ära · '+eur(n)+' · '+costText('home',l.price).toLowerCase(),()=>w.estateBuy?.(l.id)],['Mõtlen veel',()=>{}]],who)
}
function price(l,who,now=priceOf(l.id),line=R.yours){
  say(line,[['Võtan selle hinnaga · '+eur(now),()=>now<l.price?bid(l,now,who):buy(l,who)],
    ...R.bids(l,now).map(n=>['Pakun '+eur(n),()=>bid(l,n,who)]),['Jätame praegu nii',()=>{}]],who)
}
function bid(l,n,who){
  if(!net?.online)return toast('Ühendus puudub')
  asking={id:l.id,who,until:Date.now()+6000};net.send({haggle:{offer:{id:l.id,price:n}}})
}
function receive(m){
  if(m.deals&&typeof m.deals==='object'){deals=m.deals;got=net.id}
  for(const f of heard)f()
  const a=asking;if(m.error){asking=null;return toast(m.error)}
  if(!m.kind||!a||a.id!==m.id||Date.now()>a.until)return
  asking=null
  const l=byId[m.id],line=R.reply(m.kind,l,m.used)
  if(!w.game)return
  if(m.kind==='deal')return say(line,[['Ostan ära · '+eur(m.price)+' · '+costText('home',l.price).toLowerCase(),()=>w.estateBuy?.(l.id)],['Mõtlen veel · hind kehtib tunni',()=>{}]],a.who)
  if(m.kind==='counter'||m.kind==='firm'&&m.left)return price(l,a.who,m.price,line)
  say(line,[...m.kind==='insult'?[]:[['Võtan selle hinnaga · '+eur(m.price),()=>m.price<l.price?bid(l,m.price,a.who):buy(l,a.who)]],['Selge',()=>{}]],a.who)
}
onSetup(()=>{net.onHaggle=receive;w.broker={greet,about}})
onUi(61.6,()=>{if(net?.online&&got!==net.id&&Date.now()>asked){asked=Date.now()+5000;net.send({haggle:{view:true}})}})
testApi({broker:{greet,about,priceOf,dealOf,get deals(){return deals}}})
