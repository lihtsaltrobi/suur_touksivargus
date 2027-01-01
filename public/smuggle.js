// B901: salavedu. A hidden market in a garage near the platform of Tamsalu sells fictional goods; a load goes by
// train to a dealer beside the station in Tartu, Narva or Valga before the time limit. The quote shows
// the possible profit first, the dealer shows the actual one. Kept per player name like the cellar.
import {about} from './goal-rules.js'
import {box,orb,group,sign,figure,ink} from './art.js'
import {market,goods,load as crate,towns,dealerAt,day,buyPrice,quote,left,fresh,revive,knows,canKnock,start,deliver,drop,lineOf,realText,settle,euro} from './smuggle-rules.js'
import {route} from './secret-rules.js'
import {stops} from './rail.js'
import {toast,mapMarks} from './hud.js'
import {folk,isDown} from './folk.js'
import * as sound from './sound.js'
import {onPrompt,onUi,onFrame,testApi,ask,p,w,G,stats,ui,net,outside,distance,floor,seldom,afar} from './game.js'
import {releaseMouse} from './input.js'
import * as named from './name-store.js'
import {earn} from './earn.js'
import {customs,checked,caught,dutyOf,fineOf,words as toll} from './toll-rules.js' // B2135 part 4: the customs at the border towns

const dealers=Object.fromEntries(Object.keys(towns).map(t=>[t,dealerAt(t,stops)]))
const store='salavedu'
let state=fresh(),owner,shed=null,marker=null,last=''
const huts={},pin={x:market.x,z:market.z,color:0x4cff7a,icon:'€',label:'Tamsalu salaturg'}
function load(){
  const name=p.name||''
  if(owner===name&&!named.stale(store))return // B1622: or the server's copy changed under it
  owner=name
  state=named.load(store,name,revive,fresh)
}
function save(){named.save(store,owner,state)}
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry
const now=()=>net.now()
const show=(title,body,answers,how)=>{releaseMouse();last=typeof body==='string'?body:body.textContent;return ui.choose(title,body,answers,how)}
const mins=m=>Math.max(0,Math.ceil(m))+' min'

// A rusty garage with a dented door; the marker above it shows once the market is known.
function buildShed(){
  const g=group(outside,market.x,floor(market.x,market.z),market.z,market.a)
  g.name='Tamsalu salaturg'
  box(g,0x7d6f62,0,1.3,0,4.4,2.6,4)
  box(g,0x5a4a3c,0,2.7,0,4.8,.2,4.4)
  box(g,0x6d7a82,0,1.1,2.02,3,2.1,.06)
  for(let i=0;i<5;i++)box(g,0x56626a,0,.35+i*.4,2.06,3,.05,.03)
  box(g,ink,1.2,1,2.1,.12,.12,.05)
  sign(g,'GARAAŽ 7',0,2.35,2.06,1.4,.3,'#3b2f26','#e7d3b0')
  for(const [x,z] of [[-2.6,1.4],[-2.6,.6]])box(g,0x9a7146,x,.3,z,.7,.6,.7)
  marker=group(g,0,3.6,2)
  orb(marker,0x4cff7a,0,0,0,.3,.42,.3)
  marker.visible=false
  return g
}
// Each dealer: a person by a stack of crates with a hand-written sign.
function buildHut(town){
  const d=dealers[town],g=group(outside,d.x,floor(d.x,d.z),d.z,d.a)
  g.name='Diiler '+town
  g.man=folk(figure(g,town.length,{hair:town.length%5,hairColor:2,skin:1,gear:2}),{name:towns[town].dealer,role:true}) // B1920: the load waits meanwhile
  for(const [x,y] of [[1,.3],[1.7,.3],[1.35,.9]])box(g,0x9a7146,x,y,0,.6,.6,.6)
  sign(g,towns[town].dealer.toUpperCase()+' · OSTAN',0,2.9,.4,2.6,.38,'#2a2a2a','#ffe28a')
  // B2135 part 4: at a border town a customs officer in navy stands a little off, with a sign of the post.
  if(customs[town]){const o=figure(g,7,{model:1,hair:2,hairColor:1,skin:0,gear:0,coat:0x1c2a4a,fit:[10,0,0,0,1,2]});o.position.set(-2.2,0,.6);o.rotation.y=-.6;o.scale.multiplyScalar(1.15);folk(o,{name:customs[town].officer,role:true});sign(g,'TOLL · '+customs[town].post.toUpperCase(),-2.2,2.6,.6,2.4,.34,'#1c2a4a','#ffca28')}
  return g
}
// Kaarel's tip (B899): the cellar button now tells where the market is and pins it on the map.
route.start=()=>{
  load()
  const first=!state.known
  state.known=true;save();sound.ping()
  if(!w.destination)w.destination={x:market.x,z:market.z}
  if(first)toast('Kaardil: Tamsalu salaturg')
  show('Keldri-Kaarel · salavedu','"Tamsalus, raudtee ääres põllu peal, jaamast paarsada meetrit eemal, on garaaž number seitse. Seal müüakse kummikanu, salapiparkooke ja hõbedaseid nööpe odavamalt kui kuskil mujal. '+
    'Vii kast rongiga Tartusse, Narva või Valka, minu sõpradele jaama kõrval, ja enne, kui aeg täis saab. Hilinenud kaup läheb poole hinnaga, ja politsei sabas veel odavamalt."\n\n'+
    'Rong sõidab Tamsallu igast jaamast.',[['Selge',()=>{}]])
}
// The market: today's Tamsalu prices; picking a good opens the quote for every destination.
function marketPanel(){
  load()
  if(!knows(state)){state.found=true;save();toast('Leidsid Tamsalu salaturu omal käel!')}
  sound.blip()
  if(state.run)return show('Tamsalu salaturg','Su kaubik on juba täis: '+cargo()+'. Vii see enne ära.',[['Selge',()=>{}]])
  const d=day(now())
  show('Tamsalu salaturg · garaaž 7','Hämar garaaž, laest ripub pirn. Müüja sosistab: "Täna on hinnad sellised. Kast on '+crate+' tükki."\n\n'+
    Object.entries(goods).map(([k,g])=>g.name+' · €'+buyPrice(k,d)+' tk · '+g.note).join('\n')+
    (state.last?'\n\nEelmine vedu: '+result(state.last):''),
    [...Object.entries(goods).map(([k,g])=>[g.name+' · kast €'+buyPrice(k,d)*crate,()=>quotePanel(k)]),['Lahku',()=>{}]])
}
// The quote: cost, sale at each dealer, possible profit and the time limit, before any money moves.
function quotePanel(good){
  const d=day(now()),qs=Object.keys(towns).map(t=>quote(good,t,d))
  const body=document.createElement('div')
  body.id='smuggle'
  const p1=document.createElement('p')
  p1.textContent=goods[good].name+' · kast '+qs[0].qty+' tk · sul €'+stats.money
  const table=document.createElement('table')
  const row=(cells,tag='td')=>{const tr=table.insertRow();for(const c of cells){const e=document.createElement(tag);e.textContent=c;tr.append(e)}return tr}
  row(['Sihtkoht','Ost','Müük','Võimalik kasum','Aeg'],'th')
  for(const q of qs)row([q.town+' · '+q.dealer,'€'+q.cost,'€'+q.sale,euro(q.profit),q.limit+'\u00a0min']).className=q.profit>0?'ok':'bad'
  const p2=document.createElement('p')
  p2.textContent='Aeg on linnakella minutites. Hilinedes maksab diiler 40%, tagaotsituna veel 25% vähem. '+toll.warn
  body.append(p1,table,p2)
  show('Pakkumine · '+goods[good].name,body,[
    ...qs.map(q=>['Vii '+towns[q.town].into+' · €'+q.cost,()=>begin(good,q.town),stats.money<q.cost]),
    ['Tagasi',marketPanel],
  ])
}
function begin(good,town){
  load()
  const cost=start(state,good,town,now(),stats.money)
  if(!cost)return toast('Raha ei jätku')
  stats.money-=cost;save();sound.ping()
  w.destination=dealers[town]
  toast('Kast peale · '+towns[town].dealer+' ootab '+town+' jaama juures · '+state.run.limit+' min')
}
const cargo=()=>{const r=state.run;return r.qty+' × '+goods[r.good].name+' → '+r.town}
const result=r=>r.qty+' × '+goods[r.good].name+' '+r.town+'sse · ost €'+r.cost+' · makstud €'+r.paid+' · kasum '+euro(r.profit)+(r.late?' · hilinesid':'')+(r.hot?' · politsei sabas':'')+(r.duty?' · tollimaks €'+r.duty:'')+(r.dropped?' · loobusid':'')+(r.seized?' · toll võttis kauba, trahv €'+r.fine:'')
// B2135 part 4: the customs. cleared: 'duty' (declared, the duty comes out of the sale) or 'through' (a bluff that worked), for
// the delivery that follows at once.
let cleared=null
function customsPanel(town){
  const c=customs[town],r=state.run,cost=dutyOf(settle(r,now(),w.wanted).paid) // of what the dealer will pay: less when late or hot
  sound.blip()
  show(c.post,toll.stop(c.officer,c.post)+'\n\nKastis: '+cargo(),[
    [toll.declare(cost),()=>{cleared='duty';show(c.post,toll.paid(cost),[['Edasi diileri juurde',()=>dealerPanel(town)]])}],
    [toll.bluff,()=>{
      if(!caught(r)){cleared='through';return show(c.post,toll.through,[['Edasi diileri juurde',()=>dealerPanel(town)]])}
      const n=Math.min(fineOf(r),Math.max(0,Math.floor(stats.money)))
      state.last={good:r.good,town:r.town,qty:r.qty,cost:r.cost,quoted:r.sale-r.cost,paid:0,profit:-r.cost-n,seized:true,fine:n}
      state.run=null;state.trips++;state.earned-=r.cost+n
      if(n>0)stats.money-=n
      save();sound.thud?.(1)
      if(w.destination===dealers[town])w.destination=null
      toast('Molli pool: kaup konfiskeeriti · trahv €'+n)
      show(c.post,toll.seized(r.qty+' × '+goods[r.good].name,n),[['Selge',()=>{}]])
    }]])
}
// The dealer: buys only the load meant for him, once; the panel shows quoted against actual profit.
function dealerPanel(town){
  load()
  const t=towns[town]
  if(!state.run||state.run.town!==town)return show(t.dealer+' · '+town,state.run?'"See kast pole minu jaoks. '+towns[state.run.town].dealer+' ootab seda '+state.run.town+'s."':'"Mul pole sulle midagi. Kuuldavasti on Tamsalus üks garaaž…"',[['Selge',()=>{}]])
  // B2135 part 4: the customs at a border town, before the dealer: declare and pay the duty, or bluff.
  if(checked(state.run)&&!cleared)return customsPanel(town)
  const r=deliver(state,town,now(),w.wanted),cut=cleared==='duty'?dutyOf(r.paid):0
  cleared=null
  if(cut){r.paid-=cut;r.profit-=cut;r.duty=cut}
  earn(stats,r.paid,'smuggle');save();sound.ping()
  if(w.destination===dealers[town])w.destination=null
  show(t.dealer+' · '+town,(r.late?'"Hilinesid! Pool kaupa on rikutud." ':'"Täpselt õigel ajal." ')+(r.hot?'"Ja politsei on su kannul, võtan odavamalt." ':'')+
    '\n\nLubatud kasum '+euro(r.quoted)+'\nTegelik kasum '+euro(r.profit)+'\n\nOst €'+r.cost+' · makstud €'+r.paid+(r.duty?' · tollimaks €'+r.duty:''),[['Aitäh',()=>{}]])
  toast('Salavedu läbi · kasum '+euro(r.profit))
}

onUi(460,()=>{load();if(marker)marker.visible=knows(state)})
onFrame(490,dt=>{
  load()
  if(knows(state)&&!mapMarks.includes(pin))mapMarks.push(pin)
  if(state.run&&!w.game&&!G.objective){G.goal('smuggle',lineOf(state.run,now()))}
  if(p.room!=='city'){if(shed)shed.visible=false;for(const h of Object.values(huts))h.visible=false;return state.run?undefined:seldom}
  let least=distance(market)
  if(least<300){shed??=buildShed();shed.visible=true;shed.position.y=floor(market.x,market.z)}else if(shed)shed.visible=false
  for(const t in dealers){
    const d=distance(dealers[t]),near=d<250;least=Math.min(least,d)
    if(near)huts[t]??=buildHut(t)
    if(huts[t]){huts[t].visible=near;huts[t].position.y=floor(dealers[t].x,dealers[t].z)}
  }
  if(marker?.visible)marker.rotation.y+=dt*2
  return state.run?undefined:afar(least,300)
})
onPrompt(227,()=>{
  if(!free())return false
  for(const t in dealers)if(distance(dealers[t])<2.6&&!isDown(huts[t]?.man)){load();return ask('E',towns[t].dealer+(state.run?.town===t?' · müü kast':''),()=>dealerPanel(t))}
  if(distance(market)>10)return false
  load()
  if(canKnock(state,distance(market.door)))return ask('E',knows(state)?'Tamsalu salaturg · garaaž 7':'Garaažiuks on paokil · vaata sisse',marketPanel)
})
// B2290: given up from the line. The crate is lost and nothing is paid back: that is the whole price, so nothing is won by it.
function giveUp(){
  load();const town=state.run?.town,r=drop(state);if(!r)return
  save();if(w.destination===dealers[town])w.destination=null
  sound.thud?.(.6);toast('Kast jäi maha · '+goods[r.good].name+' läksid kaotsi, kaotasid €'+r.cost)
}
about('smuggle',{
  gets(){const r=state.run;if(!r)return '';const s=settle(r,now(),w.wanted);return '€'+s.paid+(s.late?' (hilinenud: 40%)':'')+(s.hot?' (politsei otsib sind: veel 25% vähem)':'')+' · kast maksis €'+r.cost},
  what(){const r=state.run;if(!r)return '';const m=left(r,now());return 'Ostsid Tamsalu salaturult kasti kaupa. '+towns[r.town].dealer+' ostab selle '+towns[r.town].at+' jaama juures. '+(m>0?'Aeg käib linna kella järgi: '+mins(m)+' on päriselt umbes '+realText(m)+'.':'Aeg sai täis, aga kaup läheb ikka kaubaks.')},
  lose(){const r=state.run;return r?'Kast läheb kaotsi ja makstud €'+r.cost+' tagasi ei saa.':''},
  to:()=>state.run&&dealers[state.run.town],quit:giveUp})
testApi({smuggle:{get state(){return state},market,dealers,goods,towns,save,load,quote:(g,t)=>quote(g,t,day(now())),
  line:()=>last,reset(){state=fresh();save()},age(m){if(state.run)state.run.start-=m*60000*45/1440;save()}}})
