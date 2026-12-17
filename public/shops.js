// B909: buying at Kalamaja Kribu-Krabu, Purksikunn and Pardiburger. The two shops are
// rooms (rooms.js enter) with a counter, the kiosk serves on the street. Food heals or
// speeds up the sprint, the corner shop's groceries go to the pantry (pantry.js).
import {shops,shopOf,buy,offer,boostUntil,priceOf} from './shop-rules.js'
import {fronts,room} from './shop-art.js'
import {enter} from './rooms.js'
import {stock} from './pantry.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onPrompt,testApi,ask,p,w,stats,net,ui,distance} from './game.js'
import {releaseMouse} from './input.js'

// One purchase; true when it went through.
function order(s,id){
  const r=buy(stats,s,id)
  if(r.ok){
    if(r.boost)w.boostUntil=boostUntil(w.boostUntil||0,performance.now(),r.boost)
    if(r.stock)for(const [k,n] of Object.entries(r.stock))stock(k,n)
    // B1014: what Alma äri hands over clinks, food crunches; a new gun goes straight into the hand.
    if(r.gun!==undefined)G.selected=r.gun
    if(r.item.heal||r.item.boost||r.item.stock)sound.munch();else sound.clang()
    net.update()
  }
  toast(r.text)
  return r
}
const at=s=>p.room===(s.room?'shop-'+s.id:'city')
function menu(s){
  releaseMouse()
  ui.choose(s.name+' · '+s.kind,'„'+s.line+'“ Sul on €'+stats.money+'.',s.menu.map(i=>{
    const o=offer(stats,i)
    return [o.name+' · €'+o.price+' · '+(o.why||o.effect),()=>{if(at(s)){order(s,i.id);if(s.id==='alma')menu(s)}},!!o.why||stats.money<o.price]
  }))
}
// The room behind a shop's door; the counter is at -z.
function visit(s){
  let world
  return {id:'shop-'+s.id,manifest:{name:s.name,peaceful:true},
    enter(v){world=v;v.warp((v.net.id%5-2)*.6,3.6);room(v,s)},
    tick(){
      const {x,z}=world.p
      if(Math.abs(x)<2.6&&z>-3.1&&z<-1.6)world.prompt('E',s.name+' · lett',()=>menu(s))
      return s.name+' · '+s.kind+' · letis E · X tänavale'
    },
    exit(){world=null}
  }
}
const near=()=>shops.find(s=>fronts[s.id]&&distance(fronts[s.id])<(s.room?2.2:2.6))
onPrompt(165,()=>{
  if(w.game||p.ride||p.seat||p.carry||p.room!=='city')return false
  const s=near()
  return !!s&&ask('E',s.room?s.name+' · astu sisse':s.name+' · telli',()=>s.room?enter(visit(s)):menu(s))
})
testApi({shops:{list:shops,priceOf:(id,item)=>priceOf(shopOf(id).menu.find(i=>i.id===item)),fronts,order:(id,item)=>order(shopOf(id),item),visit:id=>enter(visit(shopOf(id))),get boost(){return w.boostUntil||0}}})
