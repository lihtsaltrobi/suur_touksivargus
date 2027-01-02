// B909: buying at Kalamaja Kribu-Krabu, Purksikunn and Pardiburger. The two shops are
// rooms (rooms.js enter) with a counter, the kiosk serves on the street. Food heals or
// speeds up the sprint as it is eaten from the hand (snack.js), the corner shop's groceries go to the pantry (pantry.js).
import {shops,shopOf,buy,offer,priceOf,itemOf} from './shop-rules.js'
import {gear as kit} from './gear.js'
import {fronts,room} from './shop-art.js'
import {solid} from './city.js'
import {enter} from './rooms.js'
import {stock,shelves} from './pantry.js'
import {fresh,revive,list} from './raeapteek-rules.js'
import * as named from './name-store.js'
import {give} from './snack.js'
import {lay} from './counter-goods.js'
import {offer as offer_} from './laid-out.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onPrompt,onFrame,testApi,ask,p,w,stats,net,ui,distance,outside,floor,inTime} from './game.js'
import {group,dispose,box} from './art.js'
import {tills} from './vabaohu-place.js'
import {stalls as saareTurg} from './island-market-rules.js' // B2276
import {stalls as kardlaTurg} from './kardla-market-rules.js' // B2378
import {TOWEL} from './appearance.js'
import {counter} from './gifts.js'
import {releaseMouse} from './input.js'
import {funds,payLabel,setPayWay,byCard} from './pay-rules.js'
import {hide} from './repute.js' // B2119
import {gotMask} from './known.js' // B2122

// B1473: the curio shelf (the Raeapteek crocodile), per player name like the pantry and shown in it.
const kogud='kogud'
const shelf=()=>named.load(kogud,p.name||'',revive,fresh)
shelves.push(()=>{const l=list(shelf());return l?'<h3>Kogud</h3><div class=r><b>'+l+'</b></div>':''})
// One purchase: its result ({ok, text, …}). B1623: gear (Alma äri's guns, grenades and vests) is priced, charged and
// handed over through the server when it keeps gear (gear.js), so its result comes later, as a promise.
export function order(s,id){
  const i=itemOf(s,id)
  if(i&&(i.gun!==undefined||i.grenade||i.armour)&&kit.on){
    let r={ok:false,text:''}
    return kit.buy(s.id,id,()=>(r=buy(stats,s,id)).ok).then(o=>done(o.local?r:{...o,item:i}))
  }
  const mine=shelf(),r=buy(stats,s,id,mine)
  if(r.curio)named.save(kogud,p.name||'',mine)
  return done(r)
}
function done(r){
  if(r.ok){
    if(r.food)give(r.food)
    if(r.stock)for(const [k,n] of Object.entries(r.stock))stock(k,n)
    if(r.item?.hide)hide(r.item.hide)
    if(r.item?.mask)gotMask()
    // B1014: what is handed over clinks; a new gun goes straight into the hand.
    if(r.gun!==undefined)G.selected=r.gun
    sound.clang()
    net.update()
  }
  toast(r.text)
  return r
}
// B2039: what pays here: the card's account or the pocket (Alma äri takes cash only: the server sells its gear, gear.js).
const can=s=>s.id==='alma'?stats.money:funds(stats)
const have=s=>'Sul on €'+stats.money+(s.id!=='alma'&&byCard()&&stats.card?.left()?' · kontol €'+stats.card.left()+' · '+payLabel():'')
// B1442: a shop from the map says itself where its till is (shop-rooms.js here).
const at=s=>s.here?s.here():p.room===(s.room?'shop-'+s.id:'city')
// (B1967: in the shops with a room of their own the goods stand on the counter, onCounter below.)
export function menu(s){
  releaseMouse()
  const mine=shelf()
  ui.choose(s.name+' · '+s.kind,'„'+s.line+'“ '+have(s)+'.',s.menu.map(i=>{
    const o=offer(stats,i,mine),short=can(s)<o.price
    return [o.name+' · €'+o.price+' · '+(o.why||(short?'raha ei jätku':o.effect)),()=>{if(at(s))Promise.resolve(order(s,i.id)).then(()=>{if(s.id==='alma'&&at(s))menu(s)})},!!o.why||short]
  }).concat(s.id==='alma'?[]:[['Makseviis: '+payLabel()+' · vaheta',()=>{setPayWay(byCard()?'cash':'card');if(at(s))menu(s)}]], // B2039
    s.gifts?[['🎁 Jõulukink teisele mängijale…',()=>{if(at(s))counter(s)}]]:[], // B1483
    chats.map(f=>f(s)).filter(Boolean).map(([label,run])=>[label,()=>{if(at(s))run()}])),{here:true})
}
// B1524: more at the counter than the menu: fn(s) gives [label, run] or nothing (staff.js talks with the clerk). B2421: a
// third is the name of the thing on the counter it is about; without one it is asked at the clerk.
export const chats=[]
// B1387: features furnish a shop's room further, like places.js extras: fn(w,s) gives {tick(now)→text,exit()} or nothing.
export const extras=[]
// B1967: the goods on the counter (counter-goods.js): the one looked at is what E buys, with a second E for the money. The
// clerk is spoken to at the till, and the present for another player stands at the end of the row.
// B1972: the shops in houses of their own, the kiosks of the street, and through shop-rooms.js the shops of the map have it too.
const counterAt={y:1.136,z:-3.28,from:-2,to:.95},houseAt={rita:{...counterAt,y:1.13},puhvet:{...counterAt,y:1.12},raeapteek:{...counterAt,y:1.13}}
export function onCounter(s,prompt,goods,talk=goods.talk||{x:1.5,y:1.15,z:-3.6}){
  const mine=shelf()
  offer_('pood:'+s.id,prompt,()=>[
    ...s.menu.map(i=>{
      const o=offer(stats,i,mine),why=o.why||(can(s)<o.price?'raha ei jätku':'')
      return {id:i.id,name:o.name+' · €'+o.price,line:why||o.effect,off:!!why,costs:true,at:goods[i.id],run:()=>{if(at(s))order(s,i.id)}}
    }),
    ...s.gifts?[{id:'gift',name:'Jõulukink',line:'teisele mängijale',at:goods.gift,run:()=>{if(at(s))counter(s)}}]:[],
    ...chats.map(f=>f(s)).filter(Boolean).map(([label,run,on],i)=>({id:'chat'+i,name:label,line:'',at:goods[on]||talk,run:()=>{if(at(s))run()}}))
  ],{title:s.name+' · '+s.kind,text:'„'+s.line+'“ '+have(s)+'.'})
}
// The room behind a shop's door; the counter is at -z.
function visit(s){
  let world,more=[],clothes=null,goods=null
  return {id:'shop-'+s.id,manifest:{name:s.name,peaceful:true},
    enter(v){
      world=v;v.warp((v.net.id%5-2)*.6,3.6);room(v,s,solid);goods=lay(v.root,s.menu,houseAt[s.id]||counterAt,s.gifts);more=extras.map(f=>f(v,s)).filter(Boolean)
      // B1389: a towel in the sauna, the own clothes back on the way out. A new profile object, so the
      // engine and the other players rebuild the character.
      if(s.sauna){clothes=v.p.profile;v.p.profile={...clothes,kit:TOWEL};v.net.update?.()}
    },
    tick(){
      const {x,z}=world.p
      if(Math.abs(x)<2.6&&z>-3.1&&z<-1.6){if(goods)onCounter(s,(k,t,f)=>world.prompt(k,t,f),goods)}
      if(s.sauna&&Math.hypot(x-4,z-1.5)<1.9)world.prompt('E','Viska kerisele leili',()=>{
        stats.health=100;G.shake=Math.max(G.shake||0,.05);toast('Sssss… Leil käib üle. Tervis on täis.');net.update()
      })
      const said=more.map(m=>m.tick?.(world.now()/1000)).filter(Boolean)
      return [s.name+' · '+s.kind+' · letis E',...said,'uks viib tänavale','X lahku'].join(' · ')
    },
    exit(){if(s.sauna&&clothes){w.p.profile=clothes;clothes=null;w.net.update?.()}more.forEach(m=>m.exit?.());more=[];world=null}
  }
}
const near=()=>shops.find(s=>fronts[s.id]&&distance(fronts[s.id])<(s.room?2.2:2.6))
onPrompt(165,()=>{
  if(w.game||p.ride||p.seat||p.carry||p.room!=='city')return false
  const s=near()
  if(!s)return false
  if(s.room)return ask('E',s.name+' · astu sisse',()=>enter(visit(s)))
  return kiosk(s)
})
// B1972: the wares on the shelf of a kiosk in the street (shop-looks.js, shop-art.js): laid out when one comes near, taken
// in again behind one's back. In the front's own frame: x along it, z towards the street.
const hatches={part:{y:1.03,z:-.72,from:-1.3,to:1.3},putka:{y:.99,z:-.7,from:-1,to:1},raim:{y:1.265,z:-.66,from:-1.3,to:1.3},soorik:{y:1.28,z:-.7,from:-.75,to:1.75},
  // The two of the open air museum sell from a board on two legs at the wall.
  kolu:{y:1,z:-.9,from:-1.1,to:1.1,board:0x7a5a3a,at:tills.kolu},lau:{y:1,z:-.85,from:-1.2,to:1.2,board:0x7a5a3a,at:tills.lau},
  ...Object.fromEntries([...saareTurg.map(q=>['saare',q]),...kardlaTurg.map(q=>['kardla',q])].map(([of,q])=>[of+q.id,{y:.96,z:-.92,from:-1.1,to:1,at:{...q.front}}]))} // B2276: on the stall's table
const spotOf=id=>{const h=hatches[id];return h.at?(h.f??=(h.at.y=floor(h.at.x,h.at.z),h.at)):fronts[id]}
// E at a kiosk: true when it offers something.
export function kiosk(s){let said=false;const goods=onHatch(s);onCounter(s,(k,t,f)=>{said=ask(k,t,f)},goods);return said}
const set=new Map()
function onHatch(s){
  let o=set.get(s.id);const f=spotOf(s.id),h=hatches[s.id]
  if(o&&o.f!==f){dispose(o.g);o=null}
  if(!o){const g=group(outside,f.x,f.y,f.z,f.a);g.name='Kaup · '+s.name;if(h.board){box(g,h.board,0,h.y-.03,h.z,h.to-h.from+.5,.06,.42);for(const e of [h.from,h.to])box(g,h.board,e,h.y/2-.03,h.z,.08,h.y,.3)}
    set.set(s.id,o={g,f,goods:lay(g,s.menu,{...h,most:.5},s.gifts)});o.goods.talk=group(g,h.to+.35,h.y+.1,h.z)}
  return o.goods
}
let looked=0
onFrame(343.7,()=>{
  if(G.elapsed<looked)return inTime(looked-G.elapsed)
  looked=G.elapsed+.5
  for(const id in hatches){
    const f=hatches[id].at||fronts[id],o=set.get(id),d=f&&p.room==='city'&&!w.game?distance(f):Infinity
    if(!o&&d<25)onHatch(shopOf(id));else if(o&&(d>40||o.f!==spotOf(id))){dispose(o.g);set.delete(id)}
  }
})
testApi({shops:{list:shops,priceOf:(id,item)=>priceOf(shopOf(id).menu.find(i=>i.id===item)),fronts,order:(id,item)=>order(shopOf(id),item),visit:id=>enter(visit(shopOf(id))),get boost(){return w.boostUntil||0},get curios(){return shelf()}}})
