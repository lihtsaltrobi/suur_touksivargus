// B868: a shady street type now and then, more in Lasnamäe, Kopli and Ida-Virumaa (shady-rules.js). One at a
// time stands on a pavement near you, notices you within 8 m and walks over calling a line; E or being caught
// opens the talk with three answers. Running past (sprint, scooter, car) loses them. Local like the canvassers:
// others do not see yours. Never in peaceful mode (p.chill), in a room or while riding.
import {headingTo} from './facing.js'
import {stepNpc} from './npc-motion.js'
import {box,group,sign,figure,dispose} from './art.js'
import {rate,every,kindOf,names,calls,answers,outcome,step} from './shady-rules.js'
import {nearest,along} from './canvass-rules.js'
import {labelsAt} from './areas.js'
import {walkerWays} from './walker-ways-rules.js' // B1778
import {damage} from './wounds.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {fall as goDown,awayFrom} from './falls.js' // B1810
import {onFrame,onPrompt,testApi,ask,p,w,stats,ui,net,town,outside,floor,down} from './game.js'
import {releaseMouse} from './input.js'
import {locals} from './local-npcs.js'

let guy=null,nextAt=0,speed=0,lx=0,lz=0,last=''
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!ui.modal&&!down()&&!p.chill&&!(p.dead>0)
function here(){
  const t=town.current(p.x,p.z)
  return t?.areas?labelsAt(t.areas,p.x,p.z):['','','','']
}
// A pavement spot 22–34 m from you on a street at least 4 m wide, or null while the tile has no such street.
function spot(seed){
  const a=seed%628/100,r=22+seed%12,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r
  let best=null
  for(const way of town.current(x,z)?.ways||[]){
    if(way.width<4||way.line.length<2)continue
    const n=nearest(way.line,x,z)
    if(n.d<30&&(!best||n.d<best.n.d))best={way,n}
  }
  if(!best)return null
  // B1778: on a side with room for him, never on another carriageway or a median.
  const o=along(best.way.line,best.n.s),tile=town.current(x,z)
  for(const side of seed%2?[1,-1]:[-1,1]){
    const k=(best.way.width/2+1.4)*side,at={x:o.x+Math.cos(o.a)*k,z:o.z-Math.sin(o.a)*k,a:o.a}
    if(walkerWays(tile).free(best.way,at.x,at.z))return at
  }
  return null
}
// A hooded figure in dark clothes with the name above the head.
function build(seed){
  const q=spot(seed)
  if(!q)return null
  const kind=kindOf(seed>>>3),name=names[(seed>>>5)%names.length]
  const g=group(outside,q.x,floor(q.x,q.z),q.z);g.name='Kahtlane tüüp'
  const actor=figure(g,seed%4,{model:0,hair:seed%8,hairColor:(seed>>>2)%10,skin:seed%4,gear:1,fit:[0,2,1,5,0,2],bag:0,jewel:0})
  box(actor.userData.joints.body,0x1d1f24,0,1.62,-.08,.42,.34,.3) // the hood, on the body so it falls with him
  const tag=sign(g,name,0,2.15,0,1.2,.28,'#3a3d44','#f2f2f2',true)
  const c={x:q.x,z:q.z,hx:q.x,hz:q.z,mode:'idle',until:0,kind,name,seed,g,actor,tag,phase:0,bubble:null,quiet:0}
  // B1504: shots, blows and cars hit him like a passer-by (local-npcs.js); he goes down and stays down.
  c.local={actor:g,name,hit:(kind,from)=>fell(c,kind,from)}
  locals.add(c.local)
  return c
}
function fell(c,kind,from){
  if(c.down)return
  c.down=c.local.down=true;c.talked=true;c.leaving=net.now()+20000
  if(c.bubble){dispose(c.bubble);c.bubble=null}
  goDown(c.g,c.actor,{how:kind,way:awayFrom(from,c.g.position)});c.tag.visible=false
  sound.thud(3)
}
function drop(){if(guy){locals.delete(guy.local);dispose(guy.g);guy=null}}
function say(text){
  if(guy.bubble)dispose(guy.bubble)
  guy.bubble=sign(guy.g,text,0,2.6,0,Math.min(4.4,.16*text.length+.6),.34,'#ffffff','#172537',true)
  guy.quiet=net.now()+3500
}
// The talk: three answers, then they walk off and the next one comes after the usual wait.
function talk(){
  if(!guy||guy.talked)return
  const c=guy;c.talked=true;c.mode='back';c.until=Infinity
  releaseMouse()
  const line=calls[c.kind][(c.seed>>>7)%3]
  ui.choose(c.name+' · kahtlane tüüp','„'+line+'“',answers[c.kind].map(([label,id])=>[label,()=>settle(c,id)]))
}
function settle(c,id){
  const r=outcome(c.kind,id,stats.money,Math.random())
  last=r.text
  if(r.money){stats.money=Math.max(0,stats.money-r.money);sound.blip()}
  if(r.health)damage(r.health,null,c.kind==='tüli'?'Fists':'Knife')
  toast(r.text);net.update()
  c.leaving=net.now()+6000
}

onFrame(321,dt=>{
  const v=dt>0?Math.hypot(p.x-lx,p.z-lz)/dt:0
  speed=v>30?0:speed*.6+v*.4;lx=p.x;lz=p.z
  if(p.room!=='city'||w.game){if(guy)guy.g.visible=false;return}
  const now=net.now()
  // B1711: the wait for the next one starts when this one has gone, not when he came: a long talk or chase used it up.
  if(guy&&(Math.hypot(guy.x-p.x,guy.z-p.z)>90||guy.leaving&&now>guy.leaving)){drop();nextAt=now+(rate(here(),p.x)||every.town)*1000}
  if(!guy){
    const every=rate(here(),p.x)
    if(!every||!free())return
    if(!nextAt)nextAt=now+every*500
    if(now<nextAt)return
    guy=build(Math.floor(now/1000)*2654435761>>>0)
    nextAt=now+every*1000*(guy?1:.05)
    if(!guy)return
  }
  const c=guy,pl={x:p.x,z:p.z,speed,free:free()&&!c.talked}
  if(c.down){c.g.visible=true;return} // lying where he fell until he is dropped
  const ev=c.talked?null:step(c,pl,dt,now)
  if(ev==='notice')say(calls[c.kind][(c.seed>>>7)%3])
  else if(ev==='caught')talk()
  else if(ev==='dodged'){say('Kuhu sa jooksed?!');c.leaving=now+4000}
  // Walking off after the talk: away from you along the pavement.
  if(c.leaving){const dx=c.x-p.x,dz=c.z-p.z,d=Math.hypot(dx,dz)||1;c.x+=dx/d*1.4*dt;c.z+=dz/d*1.4*dt}
  const moved=Math.hypot(c.x-c.g.position.x,c.z-c.g.position.z)
  if(c.mode==='chase'||!moved&&!c.leaving)c.g.rotation.y=headingTo(c,p)
  else if(moved>.001)c.g.rotation.y=headingTo(c.g.position,c)
  c.g.position.set(c.x,floor(c.x,c.z),c.z);c.g.visible=true
  // B1551: the walkers' own gait (npc-motion.js) from where the figure stands, so the feet keep pace.
  stepNpc({position:c.g.position,userData:c.actor.userData},performance.now()/1000)
  if(c.bubble&&now>c.quiet){dispose(c.bubble);c.bubble=null}
})
onPrompt(226.6,()=>{
  if(!guy||guy.talked||!free())return false
  if(Math.hypot(guy.x-p.x,guy.z-p.z)<2.5)return ask('E',guy.name+' · kahtlane tüüp · räägi',talk)
  return false
})
testApi({shady:{get guy(){return guy&&{x:guy.x,z:guy.z,a:guy.g.rotation.y,kind:guy.kind,mode:guy.mode,name:guy.name,talked:!!guy.talked,down:!!guy.down,leg:guy.actor.userData.joints?.legs?.[0]?.rotation.x??null}},
  rate:()=>rate(here(),p.x),line:()=>last,
  spawn(seed=7,kind){drop();guy=build(seed);if(guy&&kind)guy.kind=kind;return !!guy},
  answer(id){if(guy){const c=guy;if(!c.talked){c.talked=true;c.mode='back'}settle(c,id)}},talk,drop}})
