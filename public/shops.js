// B909: buying at Kalamaja Kribu-Krabu, Purksikunn and Pardiburger. The two shops are
// rooms (rooms.js enter) with a counter, the kiosk serves on the street. Food heals or
// speeds up the sprint as it is eaten from the hand (snack.js), the corner shop's groceries go to the pantry (pantry.js).
import {shops,shopOf,buy,offer,priceOf,itemOf} from './shop-rules.js'
import {gear as kit} from './gear.js'
import {fronts,room} from './shop-art.js'
import {solid} from './city.js'
import {enter,exit} from './rooms.js'
import {stock,shelves} from './pantry.js'
import {fresh,revive,list} from './raeapteek-rules.js'
import * as named from './name-store.js'
import {give} from './snack.js'
import {lay} from './counter-goods.js'
import {offer as offer_} from './laid-out.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onPrompt,testApi,ask,p,w,stats,net,ui,distance} from './game.js'
import {TOWEL} from './appearance.js'
import {counter} from './gifts.js'
import {releaseMouse} from './input.js'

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
    // B1014: what is handed over clinks; a new gun goes straight into the hand.
    if(r.gun!==undefined)G.selected=r.gun
    sound.clang()
    net.update()
  }
  toast(r.text)
  return r
}
// B1442: a shop from the map says itself where its till is (shop-rooms.js here).
const at=s=>s.here?s.here():p.room===(s.room?'shop-'+s.id:'city')
// (B1967: in the shops with a room of their own the goods stand on the counter, onCounter below.)
export function menu(s){
  releaseMouse()
  const mine=shelf()
  ui.choose(s.name+' · '+s.kind,'„'+s.line+'“ Sul on €'+stats.money+'.',s.menu.map(i=>{
    const o=offer(stats,i,mine)
    return [o.name+' · €'+o.price+' · '+(o.why||(stats.money<o.price?'raha ei jätku':o.effect)),()=>{if(at(s))Promise.resolve(order(s,i.id)).then(()=>{if(s.id==='alma'&&at(s))menu(s)})},!!o.why||stats.money<o.price]
  }).concat(s.gifts?[['🎁 Jõulukink teisele mängijale…',()=>{if(at(s))counter(s)}]]:[], // B1483
    chats.map(f=>f(s)).filter(Boolean).map(([label,run])=>[label,()=>{if(at(s))run()}])),{here:true})
}
// B1524: more at the counter than the menu: fn(s) gives [label, run] or nothing (staff.js talks with the clerk).
export const chats=[]
// B1387: features furnish a shop's room further, like places.js extras: fn(w,s) gives {tick(now)→text,exit()} or nothing.
export const extras=[]
// B1967: the goods on the counter (counter-goods.js): the one looked at is what E buys, with a second E for the money. The
// clerk is spoken to at the till, and the present for another player stands at the end of the row.
const counterAt={y:1.136,z:-3.28,from:-2,to:.95}
function onCounter(s,world,goods){
  const mine=shelf()
  offer_('pood:'+s.id,(k,t,f)=>world.prompt(k,t,f),()=>[
    ...s.menu.map(i=>{
      const o=offer(stats,i,mine),why=o.why||(stats.money<o.price?'raha ei jätku':'')
      return {id:i.id,name:o.name+' · €'+o.price,line:why||o.effect,off:!!why,costs:true,at:goods[i.id],run:()=>{if(at(s))order(s,i.id)}}
    }),
    ...s.gifts?[{id:'gift',name:'Jõulukink',line:'teisele mängijale',at:goods.gift,run:()=>{if(at(s))counter(s)}}]:[],
    ...chats.map(f=>f(s)).filter(Boolean).map(([label,run],i)=>({id:'chat'+i,name:label,line:'',at:{x:1.5,y:1.5,z:-3.6},run:()=>{if(at(s))run()}}))
  ],{title:s.name+' · '+s.kind,text:'„'+s.line+'“ Sul on €'+stats.money+'.'})
}
// The room behind a shop's door; the counter is at -z.
function visit(s){
  let world,more=[],clothes=null,goods=null
  return {id:'shop-'+s.id,manifest:{name:s.name,peaceful:true},
    enter(v){
      world=v;v.going=false;v.warp((v.net.id%5-2)*.6,3.6);room(v,s,solid);goods=s.house?null:lay(v.root,s.menu,counterAt,s.gifts);more=extras.map(f=>f(v,s)).filter(Boolean)
      // B1389: a towel in the sauna, the own clothes back on the way out. A new profile object, so the
      // engine and the other players rebuild the character.
      if(s.sauna){clothes=v.p.profile;v.p.profile={...clothes,kit:TOWEL};v.net.update?.()}
    },
    tick(){
      const {x,z}=world.p
      if(Math.abs(x)<2.6&&z>-3.1&&z<-1.6){if(goods)onCounter(s,world,goods);else world.prompt('E',s.name+' · lett',()=>menu(s))}
      if(s.sauna&&Math.hypot(x-4,z-1.5)<1.9)world.prompt('E','Viska kerisele leili',()=>{
        stats.health=100;G.shake=Math.max(G.shake||0,.05);toast('Sssss… Leil käib üle. Tervis on täis.');net.update()
      })
      // B1386: walking into the street door leaves too, after this frame.
      if(Math.abs(x)<1.1&&z>4.4&&!world.going){world.going=true;setTimeout(()=>{if(w.game?.id==='shop-'+s.id)exit()})}
      const said=more.map(m=>m.tick?.(world.now()/1000)).filter(Boolean)
      return [s.name+' · '+s.kind+' · letis E',...said,'uks või X tänavale'].join(' · ')
    },
    exit(){if(s.sauna&&clothes){w.p.profile=clothes;clothes=null;w.net.update?.()}more.forEach(m=>m.exit?.());more=[];world=null}
  }
}
const near=()=>shops.find(s=>fronts[s.id]&&distance(fronts[s.id])<(s.room?2.2:2.6))
onPrompt(165,()=>{
  if(w.game||p.ride||p.seat||p.carry||p.room!=='city')return false
  const s=near()
  return !!s&&ask('E',s.room?s.name+' · astu sisse':s.name+' · telli',()=>s.room?enter(visit(s)):menu(s))
})
testApi({shops:{list:shops,priceOf:(id,item)=>priceOf(shopOf(id).menu.find(i=>i.id===item)),fronts,order:(id,item)=>order(shopOf(id),item),visit:id=>enter(visit(shopOf(id))),get boost(){return w.boostUntil||0},get curios(){return shelf()}}})
