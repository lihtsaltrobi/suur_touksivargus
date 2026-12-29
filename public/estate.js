// B912: Maakler Mõnus. The listings (portal.js), the purchase, "Minu kodud", a door at each listed home's real building and the way in.
// Rules and listings are in plugins/maakler/rules.js, the agency room and the homes in its index.js.
// B1559: the deeds and each home's furniture live on the server per player identity (server/estate.mjs,
// {estate:…} messages); this tab keeps the last answer. Deeds this browser kept before move over once.
import {group,box,orb,sign,batch,dispose,ink} from './art.js'
import {local,inside} from './city.js'
import {frontageFor} from './places.js'
import {listings,byId,buy,reviveOwned,ownedKey,layoutKey,starterHome,agency,starter,roomOf,validHomeLayout} from './plugins/maakler/rules.js'
import {readLayout as readHome,wire} from './plugins/home/layout.js'
import {enter} from './rooms.js'
import {toast,mapMarks} from './hud.js'
import {ping} from './sound.js'
import {homes as houses} from './luxury-rules.js' // B2074
import {doorOfHouse} from './luxury-room.js'
import {onSetup,onUi,onPrompt,ask,testApi,p,w,net,stats,town,outside,plugins,phoneApp,distance} from './game.js'
import {releaseMouse} from './input.js'
import {funds} from './pay-rules.js'
import {portal} from './portal.js'
import {locked,hostsOf,visit,doorHears} from './homelock.js'
import {booking,state,when,comeIn,atDoor,agree,callOff,touring,onShowing,besideBroker} from './showing.js' // B2071
import {priceOf,dealOf,onDeals} from './broker-talk.js' // B2072

import {changed as rentNews,of as rentOf,letTo,knock,load as loadRent,wearOf} from './rent.js' // B2089
import {condWord} from './rent-rules.js'

let owned=[],layouts={},got=false,gotOn=null,asked=0,legacySent=null,buying=null
const doors=new Map() // listing id → {g,x,z,a,y,stamp}
const marks=[]
// B926: other homes (a self-built house) list themselves under Minu kodud: functions returning homes or [].
export const moreHomes=[]
// B871: the listings this identity owns, for the Lahku dialog's lock check (leave.js).
export const ownedHomes=()=>owned.map(id=>({id,title:byId[id].title}))
const eur=n=>'€'+n.toLocaleString('et-EE')
const store={
  get(k){try{return localStorage.getItem(k)}catch{return null}},
  drop(k){try{localStorage.removeItem(k)}catch{}}
}
// What this browser kept before B1559 under the player's name: the deeds and their furniture.
function legacy(){
  const name=p.name||'',ids=reviveOwned(store.get(ownedKey(name)))
  if(!ids.length)return null
  const saved={}
  for(const id of ids){try{const v=validHomeLayout(JSON.parse(store.get(layoutKey(name,id))),id);if(v)saved[id]=v}catch{}}
  return {name,ids,saved}
}
// Asks the server for this identity's homes: once a connection (again after a reconnect), and again if unanswered.
function load(){
  if(!net?.online||got&&gotOn===net.id||Date.now()<asked)return
  asked=Date.now()+5000
  const old=legacy()
  legacySent=old
  net.send({estate:{view:true,...old?{legacy:old.ids,layouts:old.saved}:{}}})
}
function receive(m){
  if(m.op==='save'){if(m.error)toast('Mööbel jäi salvestamata · '+m.error);return}
  if(Array.isArray(m.owned)){
    owned=m.owned.filter(id=>Object.hasOwn(byId,id))
    layouts=m.layouts&&typeof m.layouts==='object'?m.layouts:{}
    got=true;gotOn=net.id
    // The old browser copy has moved (or was refused once and for all): it is not sent again.
    if(legacySent){store.drop(ownedKey(legacySent.name));for(const id of legacySent.ids)store.drop(layoutKey(legacySent.name,id));legacySent=null}
    if(m.adopted?.length)toast('Sinu kodud on nüüd kindlalt alles: '+m.adopted.map(id=>byId[id]?.title).join(', '))
    mark();loadRent(true)
  }
  if(m.bought&&byId[m.bought]){
    const l=byId[m.bought]
    if(buying===m.bought){ping();toast('Ostetud: '+l.title+' · uks on aadressil '+l.street+', '+l.city)}
  }
  if(m.error&&buying&&m.id===buying)toast(m.error)
  if(m.bought===buying||m.id===buying)buying=null
  draw()
}
// Owned homes get a pin on both maps.
function mark(){
  marks.length=0
  for(const id of owned){const l={...byId[id],...byId[id].house&&doorOfHouse(houses[byId[id].house])};marks.push({id,x:l.x,z:l.z,color:0x2f9e6e,icon:'⌂',label:l.title})}
  for(let i=mapMarks.length-1;i>=0;i--)if(mapMarks[i].estate)mapMarks.splice(i,1)
  for(const m of marks)mapMarks.push({...m,estate:true})
}
function show(l){
  if(l.house)l={...l,...doorOfHouse(houses[l.house])}
  w.destination={x:l.x,z:l.z,label:l.title};toast('Kaardil: '+l.title+' · '+l.street+', '+l.city)
}
// The panel checks what it can (name, money, not yet owned); the server decides and takes the money.
// style (B2076): '' with the plain furniture, 'tuhi' or a style; total: what the page showed for both.
function purchase(id,style='',total=0){
  // B2039: by card from the account when that is the way and it covers the price, else from the pocket.
  const left=stats.card?.left()||0,price=byId[id]&&(style?total:priceOf(id)),card=left>=(price??Infinity)
  const r=buy(owned,id,card?left:stats.money,p.name,price)
  if(r.error){toast(r.error);return false}
  if(!net?.online){toast('Ostuks on vaja ühendust');return false}
  buying=id
  net.send({estate:{buy:id,card:card||undefined,...style?{style,total}:{}}})
  return true
}

// B2039: the pocket, and the account when the player pays by card.
const wallet=()=>'Sul on '+eur(stats.money)+(stats.card?.left()?' · kontol '+eur(stats.card.left()):'')
const flatDeed=()=>store.get('apartment:'+(p.name||'').trim().toLowerCase())==='1'
// B2065: the listings are the pages of portal.js, on the computer of the broker's desk and in the phone.
const pages=portal({owned:()=>owned,buying:()=>buying,wallet,load,buy:purchase,
  cond:l=>{const r=wearOf(l);return r&&condWord(r.reduce((s,q)=>s+q.c*q.part,0))},
  mine:()=>[...(flatDeed()?[{...starterHome,...local(-5.3,7)}]:[]),...owned.map(id=>byId[id]),...moreHomes.flatMap(f=>f())],
  enough:price=>funds(stats)>=price,
  canBuy:id=>p.room==='maakler'&&!!w.game?.current&&(!w.game.current()||touring()===id),booking,touring,when,agree,callOff,priceOf,dealOf,
  show,office:()=>{w.destination={x:agency.x,z:agency.z,label:agency.name};toast('Kaardil: '+agency.name+' · '+agency.street)}})
const draw=()=>pages.draw()
rentNews.push(()=>pages.beat(true));onShowing(()=>pages.draw());onDeals(()=>pages.draw())
function open(){releaseMouse();load();pages.desk()}

// A door on the wall of the home's own building (the map's footprints), drawn once the tiles are in.
function doorsNear(){
  const tiles=[...town.tiles.values()].filter(t=>t.built&&Math.abs(t.x-p.x)<400&&Math.abs(t.z-p.z)<400)
  for(const l of listings){
    if(l.house){houseDoor(l);continue}
    const near=Math.abs(l.x-p.x)<240&&Math.abs(l.z-p.z)<240,d=doors.get(l.id)
    if(!near||p.room!=='city'){if(d&&!near){dispose(d.g);doors.delete(l.id)}continue}
    const own=tiles.filter(t=>Math.abs(t.x-l.x)<200&&Math.abs(t.z-l.z)<200)
    if(!own.some(t=>Math.round(l.x/300)*300===t.x&&Math.round(l.z/300)*300===t.z))continue
    const let_=rentOf(l.id),word=!owned.includes(l.id)?'MÜÜGIL · '+eur(l.price):let_?.tenant?let_.tenant.first.toUpperCase():let_?.mode==='list'?'ÜÜRILE ANDA':let_?.mode==='sale'?'MÜÜGIL':'KODU'
    const stamp=own.map(t=>t.built).join()+word
    if(d?.stamp===stamp)continue
    if(d)dispose(d.g)
    const at=frontageFor({x:l.x,z:l.z},own.flatMap(t=>t.solids),inside)||{x:l.x,z:l.z,a:0},y=town.height(at.x,at.z)
    const g=group(outside,at.x,y,at.z,at.a),mine=owned.includes(l.id)
    box(g,ink,0,1.22,-.97,1.6,2.48,.19)
    box(g,mine?0x2f9e6e:0x7a6a58,0,1.2,-.86,1.26,2.23,.064)
    orb(g,0xffd57a,.41,.95,-.8,.16,.16,.16)
    batch(g)
    sign(g,l.street.toUpperCase(),0,2.75,-.82,2.6,.48,'#1d5f44','#ffffff')
    sign(g,word,0,1.8,-.8,1.1,.3,mine?'#2f9e6e':'#ffffff',mine?'#ffffff':'#1d5f44')
    doors.set(l.id,{g,x:at.x,z:at.z,a:at.a,y,stamp})
  }
}
// B2074: a house of its own has its door where it was drawn (luxury-rules.js); only what the door says is put there.
function houseDoor(l){
  const at=doorOfHouse(houses[l.house]),near=Math.abs(at.x-p.x)<240&&Math.abs(at.z-p.z)<240,d=doors.get(l.id)
  if(!near||p.room!=='city'){if(d&&!near){dispose(d.g);doors.delete(l.id)}return}
  const mine=owned.includes(l.id),built=town.current(at.x,at.z)?.built;if(!built||d?.stamp===built+','+mine)return
  if(d)dispose(d.g)
  const y=town.height(at.x,at.z),g=group(outside,at.x,y,at.z,at.a),fixed=!!houses[l.house].streetDoor
  sign(g,mine?'KODU':'MÜÜGIL · '+eur(l.price),fixed?0:1.9,fixed?1.7:2,fixed?-.7:-1.04,1.3,.3,mine?'#2f9e6e':'#ffffff',mine?'#ffffff':'#1d5f44')
  doors.set(l.id,{g,x:at.x,z:at.z,a:at.a,y,stamp:built+','+mine})
}
export function goHome(id){
  const game=plugins.find(g=>g.id==='maakler')
  if(!game?.pick||!owned.includes(id)||letTo(id))return false
  game.pick(id);enter(game);return true
}
// The home's furniture for the room (plugins/maakler/index.js): the server's copy, kept here after each save.
const home={
  load:id=>readHome(layouts[id],roomOf(byId[id]))||starter(byId[id]),
  save(id,layout){layout=layouts[id]=wire(layout);if(net?.online)net.send({estate:{save:{id,layout}}});else toast('Mööbel jääb alles selle mängukorra lõpuni')}
}
// B2068: furnished on another page of this player: the next visit home starts from that.
doorHears.push(({furniture:f})=>{if(f&&owned.includes(f.id))layouts[f.id]=f.layout})
onSetup(()=>{w.rentPage=id=>pages.mine(id);w.estate=open;w.estateHome=home;w.estateBuy=purchase;w.estateGo=goHome;w.estateOwned=id=>owned.includes(id);w.showTour=touring;w.estateLook=id=>{open();pages.look(id)};net.onEstate=receive;pages.phone(phoneApp)})
let beat=0
onUi(60,()=>{if(performance.now()>beat){beat=performance.now()+1000;pages.beat()}load();doorsNear();const b=booking();atDoor(b?doors.get(b.id):null,b?.id)})
// After the stairwell (145), before the plugin markers (160).
onPrompt(151,()=>{
  if(p.room!=='city'||w.game||p.ride||p.carry||p.seat)return false
  for(const [id,d] of doors){
    if(distance(d)>1.8&&!besideBroker(id)||Math.abs(d.y-p.y)>2)continue
    const l=byId[id]
    if(letTo(id))return ask('E','Koputa · '+letTo(id).first+' elab siin'+(letTo(id).ev?' · ootab sind':''),()=>knock(id)) // B2089
    if(owned.includes(id))return ask('E','Kodu · '+l.title+(locked(id)?' · 🔒 lukus':' · 🔓 lahti'),()=>goHome(id))
    if(booking()?.id===id&&state()==='now')return ask('E','Maakler ootab · astu sisse · '+l.title,comeIn)
    // B871: someone at home behind an open door of this home lets a visitor in (homelock.js).
    const host=hostsOf(id)[0]
    if(host)return ask('E','Astu sisse · '+(host.name||'keegi')+' on siin · uks on lahti',()=>visit(host))
    return ask('E',l.street+' · müügil '+eur(l.price)+(booking()?.id===id?' · '+when():' · vaata kuulutust'),()=>{if(!phoneApp.open)phoneApp.toggle();phoneApp.use('uksematt');pages.look(id)})
  }
})
testApi({estate:{open,pages,draw,purchase,goHome,owned:()=>[...owned],layouts:()=>JSON.parse(JSON.stringify(layouts)),get got(){return got},
  door:id=>{const d=doors.get(id);return d&&{x:d.x,z:d.z,a:d.a}},listings,set money(v){stats.money=v}}})
