// B868: a MUPO officer on foot (road-art.js, B1463) who sees you ride a scooter on the pavement within 15 m
// fines you (mupo-rules.js scooter), at most once a minute, with a word above their head. Peaceful mode
// (p.chill) and rooms are left alone.
import {dispose} from './art.js'
import {distance as lineDistance} from './city.js'
import {scooter,sight,again,pavementSpeed,onPavement} from './mupo-rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onFrame,testApi,p,w,stats,net,town,seldom} from './game.js'
import {sayOver} from './chats-bubble.js'

let next=0,said=null,saidUntil=0,last=''
// The nearest MUPO officer on foot within sight, shown on the street.
function officer(){
  let best=sight,found=null
  for(const t of town.tiles.values())for(const o of t.walkers){
    if(!o.officer||o.actor.visible===false)continue
    const d=Math.hypot(o.actor.position.x-p.x,o.actor.position.z-p.z)
    if(d<best){best=d;found=o}
  }
  return found
}
const pavement=()=>onPavement(town.current(p.x,p.z)?.ways||[],p.x,p.z,lineDistance)
onFrame(322,()=>{
  const now=net.now()
  if(said&&now>saidUntil){dispose(said);said=null}
  if(p.ride!=='Bolt'&&!said)return seldom
  if(p.ride!=='Bolt'||p.room!=='city'||w.game||p.chill||now<next||Math.abs(p.speed||0)<pavementSpeed)return
  if(!pavement())return
  const o=officer()
  if(!o)return
  next=now+again
  const fine=Math.min(scooter,Math.max(0,stats.money))
  stats.money-=fine;net.update();sound.blip()
  last='MUPO: tõuksiga kõnniteel · trahv €'+fine
  toast(last)
  if(said)dispose(said)
  said=sayOver(o.actor,'Kõnniteel tõuksiga ei sõideta!',0,2.6,0);saidUntil=now+4000
})
testApi({mupoFines:{pavement,officer:()=>{const o=officer();return o&&{x:o.actor.position.x,z:o.actor.position.z}},line:()=>last,reset(){next=0}}})
