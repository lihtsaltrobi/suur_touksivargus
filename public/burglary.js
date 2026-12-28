// B871: break-ins into the made-up NPC flats (burglary-rules.js): their doors in the city, E to pick the lock, and the
// lock pick itself, a few seconds of setting pins with Space, E, a tap or the pad's button. The server (server/msg/
// homelock.mjs) starts and ends each pick, checks where the player stands and how long it took, and pays the loot. The
// alarm of a failed pick is a burglary the neighbours saw (the server reports it); a pick that police or passers-by
// see is reported here (police-play.js offend), as every other crime of the page is.
import {group,box,orb,sign,batch,dispose,ink} from './art.js'
import {flats,flatOf,fresh,press,markerAt,game} from './burglary-rules.js'
import {crimes} from './chase.js'
import {offend} from './police-play.js'
import {doorHears} from './homelock.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onPrompt,onUi,testApi,ask,p,w,net,town,outside,distance} from './game.js'
import {releaseMouse} from './input.js'
import {layer} from './pad-extras.js'
import {forLayer} from './pad-rules.js'
import {pad} from './rumble.js'

const words=()=>pad.on?forLayer('Space või E, kui nõel on rohelisel · Esc loobu','lockpick',pad.xbox):'Space, E või puudutus, kui nõel on rohelisel · Esc loobu'
const doors=new Map() // flat id -> {g, y, stamp}
let asking=null,pick=null,box_=null,raf=0

// The doors near the player, drawn once their tile is in (its height known).
function doorsNear(){
  for(const f of flats){
    const d=doors.get(f.id),near=Math.abs(f.door.x-p.x)<240&&Math.abs(f.door.z-p.z)<240
    if(!near||p.room!=='city'){if(d&&!near){dispose(d.g);doors.delete(f.id)}continue}
    const t=town.tiles.get(Math.round(f.door.x/300)+','+Math.round(f.door.z/300))
    if(!t?.built)continue
    const stamp=String(t.built)
    if(d?.stamp===stamp)continue
    if(d)dispose(d.g)
    const y=town.height(f.door.x,f.door.z),g=group(outside,f.door.x,y,f.door.z,f.door.a)
    box(g,ink,0,1.22,-.97,1.5,2.48,.19)
    box(g,0x2c3e66,0,1.2,-.86,1.16,2.23,.064)
    for(const v of [.55,1.2,1.85])box(g,0x24324f,0,v,-.82,.9,.42,.02)
    orb(g,0xd9b45a,.4,1.02,-.8,.12,.12,.12)
    box(g,0x8c8f94,.4,1.22,-.81,.1,.16,.04) // the lock
    batch(g)
    sign(g,f.name.replace(/ korter$/,'').toUpperCase(),0,2.62,-.82,2.2,.34,'#e9e2cf','#2c3e66')
    doors.set(f.id,{g,y,stamp})
  }
}
// The lock pick's own small panel over the game.
function panel(f){
  const el=document.createElement('div')
  el.id='lockpick';el.lang='et'
  el.style.cssText='position:fixed;left:50%;bottom:16%;transform:translateX(-50%);width:min(460px,92vw);padding:16px 18px 14px;border-radius:18px;'+
    'background:#0f1726ee;border:2px solid #ffffff2e;color:#fff;font:600 15px system-ui,sans-serif;z-index:60;text-align:center;user-select:none;touch-action:none'
  el.innerHTML='<b style="font-size:18px">🔐 '+f.name+'</b><div class="pins" style="margin:10px 0 4px;font-size:22px;letter-spacing:6px"></div>'+
    '<div class="bar" style="position:relative;height:30px;border-radius:15px;background:#ffffff1f;margin:10px 4px;overflow:hidden">'+
    '<i class="zone" style="position:absolute;top:0;bottom:0;background:#2fbf5acc;border-radius:15px"></i>'+
    '<i class="mark" style="position:absolute;top:0;bottom:0;width:8px;margin-left:-4px;background:#ffd54a;border-radius:4px;box-shadow:0 0 8px #ffd54a"></i></div>'+
    '<small class="hint" style="display:block;color:#c5d0e0;font-weight:600">'+words()+'</small>'
  document.body.append(el)
  return el
}
function draw(){
  if(!pick)return
  const t=performance.now()/1000,pin=pick.s.pins[Math.min(pick.s.i,pick.s.pins.length-1)]
  box_.querySelector('.pins').textContent=pick.s.pins.map((_,i)=>i<pick.s.i?'●':'○').join(' ')
  const zone=box_.querySelector('.zone'),mark=box_.querySelector('.mark')
  zone.style.left=((pin.c-pin.h)*100)+'%';zone.style.width=(pin.h*200)+'%'
  mark.style.left=(markerAt(pin,t-pick.s.t0)*100)+'%'
  box_.querySelector('.hint').textContent=pick.s.misses?'Vigu '+pick.s.misses+'/'+game.misses+' · veel üks ja häire läheb tööle':words()
  raf=requestAnimationFrame(draw)
}
function close(){
  cancelAnimationFrame(raf);raf=0
  removeEventListener('keydown',key,true)
  box_?.remove();box_=null;pick=null
}
function hit(){
  if(!pick)return
  const was=pick.s.i
  pick.s=press(pick.s,performance.now()/1000)
  if(pick.s.i>was)sound.blip?.();else sound.thud?.(.6)
  if(!pick.s.done)return
  const {id}=pick,ok=pick.s.done==='open'
  close()
  net.send({door:{picked:{id,ok}}})
}
function key(e){
  if(!pick)return
  e.stopPropagation()
  if(e.repeat)return
  if(e.code==='Space'||e.code==='KeyE'||e.code==='Enter'){e.preventDefault();hit()}
  else if(e.code==='Escape'){e.preventDefault();close();toast('Jätsid luku rahule')}
}
function open(id,seed){
  const f=flatOf(id)
  if(!f||pick)return
  releaseMouse()
  pick={id,s:fresh(seed,performance.now()/1000)}
  box_=panel(f)
  box_.addEventListener('pointerdown',e=>{e.preventDefault();hit()})
  addEventListener('keydown',key,true)
  draw()
}
export function start(f){
  if(!net?.online)return toast('Luku muukimiseks on vaja ühendust')
  if(pick||w.game||p.ride||p.seat||p.carry)return
  asking=f.id
  net.send({door:{pick:{id:f.id}}})
}
doorHears.push(m=>{
  if(m.pick&&m.pick.id===asking){asking=null;open(m.pick.id,m.pick.seed)}
  if(m.error&&asking)asking=null
  if(m.loot){
    const f=flatOf(m.loot.id)
    if(m.loot.n>0){sound.ping?.();toast('Leidsid '+m.loot.find+' €'+m.loot.n+' · '+(f?.name||''))}
    else toast('Kapid on tühjad · seekord ei leidnud midagi')
    offend(crimes.burglary) // only when police or a passer-by sees it
  }
  if(m.alarm){
    toast('🚨 Häire! Naabrid helistavad politseisse')
    offend(crimes.burglary,true)
  }
})
layer('lockpick',{on:()=>!!pick})
onUi(62,doorsNear)
// After the Maakler homes' doors (151), before the bank (152).
onPrompt(151.5,()=>{
  if(p.room!=='city'||w.game||p.ride||p.carry||p.seat||pick)return false
  for(const f of flats){
    const d=doors.get(f.id)
    if(!d||distance(f.door)>1.8||Math.abs(d.y-p.y)>2)continue
    return ask('E','Muugi lukku · '+f.name,()=>start(f))
  }
})
testApi({burglary:{flats,start,open,hit,get pick(){return pick&&{id:pick.id,...pick.s}},close,door:id=>{const d=doors.get(id);return d?{drawn:true,y:d.y}:null}}})
