// Entering and leaving rooms (plugins, venues, the apartment) and eating there.
import {group,dispose} from './art.js'
import {local} from './city.js'
import {order,meal} from './eatery.js'
import {give} from './snack.js'
import {toast} from './hud.js'
import {progress} from './progress.js'
import * as sound from './sound.js'
import {G,testApi,onEvent,p,stats,w,net,scene,outside,ui,distance} from './game.js'
import {releaseMouse} from './input.js'
import {visits} from './visit-rules.js'
import {hostsOf,visit as visitHost} from './homelock.js'
import {korter} from './homelock-rules.js'
import {onFrame,town} from './game.js'
import * as D from './room-door-rules.js'
import {inside} from './city.js'

export const deeds=new Set()
// B871: at the KORTER door, an owner at home behind an open door lets a visitor in (homelock.js); else one's own flat.
export function visitHome(game){
  const hosts=hostsOf(korter)
  if(!hosts.length)return ownFlat(game)
  releaseMouse()
  ui.choose('Korter 62','Kuhu lähed?',[['Minu korter',()=>ownFlat(game)],...hosts.slice(0,4).map(q=>['Külla · '+(q.name||'keegi'),()=>visitHost(q)]),['Tagasi',()=>{}]])
}
function ownFlat(game){
  const key='apartment:'+p.name.trim().toLowerCase()
  try{if(progress.get('apartment',p.name)===true)deeds.add(key)}catch{} // B1622: per identity on the server (progress.js)
  if(deeds.has(key))return enter(game)
  releaseMouse()
  const price=game.manifest.price
  ui.purchase(price,()=>{
    if(w.game||p.ride||p.seat||p.carry||distance(local(...game.manifest.at))>=2.1||deeds.has(key))return
    if(stats.money<price)return toast('Korteri jaoks on vaja €'+price)
    // B1624: with a server purse the flat's price is charged when the server makes it (home plugin claim).
    if(!net.online)stats.money-=price
    deeds.add(key)
    progress.set('apartment',p.name,true)
    enter(game)
  })
}
const visit=visits(exit)
export function enter(game){
  if(p.ride||p.seat||p.carry)return toast('Tule enne maha või pane kast käest')
  w.back={x:p.x,y:p.y,z:p.z,a:p.a}
  w.shell=w.lid=null;w.game=game; // lid (B2147): {y, back}: how high the room's ceiling hangs and from which z (behind it a terrace); the camera (view.js) and a jump stay under it
  w.leave=visit.open();outside.visible=false;w.root=group(scene);w.solids=[];w.ways=[];going=D.fresh();p.room=game.id
  net.update();game.enter(w);net.update();w.events.dispatchEvent(new Event('enter'))
}
export function exit(){
  if(!w.game)return
  visit.close();w.game.exit();dispose(w.root);w.root=outside;outside.visible=true
  // The room's fallen bodies went with its root; the city ones stay.
  G.bodies=G.bodies.filter(b=>b.room==='city')
  Object.assign(p,w.back,{room:'city'});w.game=w.lid=w.covers=null;w.solids=[];G.vy=G.kick=0;G.pitch=.126
  net.update();w.events.dispatchEvent(new Event('exit'))
}
// B2063: out through the door by walking against it: a room's doors are in w.ways (room-door.js). What a game says with
// busy() is a round one is in: then the door wants leaning on, after a word. Outside one faces away from the house.
let going=D.fresh()
onFrame(301,dt=>{
  if(!w.game||!w.ways?.length)return
  let at=null
  for(let i=0;i<w.ways.length;i++){
    const d=w.ways[i]
    if(d.y!==undefined&&Math.abs(p.y-d.y)>1.5)continue // B2074: on another floor
    if(D.pushing(d,p.x,p.z,G.goX,G.goZ))at=d
  }
  const did=D.step(going,dt,!!at,!!at&&!!w.game.busy?.())
  if(did==='hint')toast(D.inTheRound)
  if(did==='out')walkOut(at)
})
export function walkOut(d){
  if(d.run)return d.run()
  const {x,z}=w.back,walls=[]
  for(const t of town.tiles.values())for(const b of t.solids)if((b.maxX??b.x+30)>x-7&&(b.minX??b.x-30)<x+7&&(b.maxZ??b.z+30)>z-7&&(b.minZ??b.z-30)<z+7&&b.h>w.back.y+1)walls.push(b)
  w.back.a=D.outward(x,z,(u,v)=>walls.some(b=>inside(b,u,v,0)))??w.back.a+Math.PI
  sound.thud(1.2);exit()
}
// B1434: Triinu baar keeps its original roast. Other counters choose a food key.
export function eat(key='praad'){
  if(p.ride||p.seat||p.carry)return
  const r=order(stats,key);toast(r.text)
  if(!r.ok)return
  sound.clang();give(key);net.emit({eat:key==='praad'?1:key})
}
onEvent(150,(e,by)=>{
  // B1529: in the city (a room inside its house) only those near by hear who ordered what.
  if(e.eat&&!w.game){const q=net.players.find(o=>o.id===by);if(by!==net.id&&!(q&&q.room==='city'&&distance(q)<30))return}
  if(e.eat===1)toast(w.name(by)+' sööb seapraadi')
  else if(e.eat){
    const item=meal(e.eat)
    if(item)toast(w.name(by)+' tellis · '+item.name)
  }
})
// The room's own handler sees every event last.
onEvent(1000,(e,by)=>{w.game?.receive?.(e,by)})
testApi({enter,exit})
