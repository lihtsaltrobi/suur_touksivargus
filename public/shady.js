// B868: a shady street type now and then, more in Lasnamäe, Kopli and Ida-Virumaa (shady-rules.js). He
// stands on a pavement, notices you within 8 m and walks over calling a line; E or being caught
// opens the talk with three answers. Running past (sprint, scooter, car) loses them. Never in peaceful mode (p.chill),
// in a room or while riding.
// B1922: the same man for every player near by: each 150 m square of a town has one or nobody for four minutes, by the
// shared clock and its seed. He goes after one player at a time; the others see him walk over, hear what he says and see
// him leave or fall (shared-people.js). Whoever has had one is left alone for as long as before (B1711).
import {apart} from './turn-rules.js'
import {headingTo,headingOf} from './facing.js'
import {stepNpc} from './npc-motion.js'
import {T,box,orb,group,sign,figureSteps,dispose} from './art.js'
import {begin,late,finish as whole} from './build-steps.js'
import {sharer} from './picture-share.js'
import {loiters,housesOf,rate,every,kindOf,names,calls,answers,outcome,step,parting,parted,shout} from './shady-rules.js'
import {nearest,along,pace} from './canvass-rules.js'
import {labelsAt} from './areas.js'
import {walkerWaysOf} from './walker-ways-rules.js' // B1778
import {damage} from './wounds.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {folk,isDown} from './folk.js'
import {HOT,TOWN,OFF,dice,present,seedOf,parse,middle,strolled} from './shared-people-rules.js'
import {noteOf,mine,busy,known,keysHere,lateFor,tellTaken,whereIs,take,update,letGo,finish,hitBy,lay,tileAt} from './shared-people.js'
import {onFrame,onPrompt,testApi,ask,p,w,stats,ui,net,town,outside,floor,down,G,groundUnder,inTime} from './game.js'
import {releaseMouse} from './input.js'

const see=95,keepTo=130,lies=20
let casting=null // the square whose figure is in the making: {k,steps}
let own=null,nextAt=0,speed=0,lx=0,lz=0,last='',look=0
const cast=new Map() // by key; null where nobody stands
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!ui.modal&&!G.pushing&&!down()&&!p.chill&&!(p.dead>0)
const labels=(x,z)=>{const t=town.current(x,z);return t?.areas?labelsAt(t.areas,x,z):['','','','']}
const wait=()=>(rate(labels(p.x,p.z),p.x)||every.town)*1000
// A pavement spot in this square on a street at least 4 m wide, or null.
// B2423: in steps: the walkers' ways are worked out anew when a tile beside comes, which held up one picture for 126 ms on an Xbox.
function* spot(seed,q,tile){
  const walking=yield* walkerWaysOf(tile),houses=housesOf(tile)
  for(let i=0;i<4;i++){
    const x=q.x+(dice(seed,20+i)-.5)*130,z=q.z+(dice(seed,30+i)-.5)*130
    let best=null
    for(const way of tile.ways){
      if(late())yield
      if(way.width<4||way.line.length<2)continue
      const n=nearest(way.line,x,z)
      if(n.d<30&&(!best||n.d<best.n.d))best={way,n}
    }
    if(!best)continue
    // B1778: on a side with room for him, never on another carriageway or a median.
    const o=along(best.way.line,best.n.s)
    for(const side of seed%2?[1,-1]:[-1,1]){
      const k=(best.way.width/2+1.4)*side,at={x:o.x+Math.cos(o.a)*k,z:o.z-Math.sin(o.a)*k,a:o.a}
      if(Math.abs(at.x-q.x)<76&&Math.abs(at.z-q.z)<76&&loiters(best.way,houses,at.x,at.z)&&walking.free(best.way,at.x,at.z))return at
    }
  }
  return null
}
// Who stands in the square of this key: undefined while its tile is not ready, null for nobody.
function* cast1(k){
  const seed=seedOf(k),{cx,cz}=parse(k),q=middle('s',cx,cz),tile=tileAt(q.x,q.z)
  if(!tile)return
  const often=rate(labels(q.x,q.z),q.x),at=often&&present(seed,often===every.hot?HOT:TOWN)&&(yield* spot(seed,q,tile))
  if(!at)return null
  if(late())yield
  return yield* build(k,seed,at)
}
// A hooded figure in dark clothes with the name above the head.
// B1982: he and his name in steps, out of the scene till he is done (gather()).
function* build(k,seed,q,kind=kindOf(seed>>>3)){
  const actor=yield* figureSteps(new T.Group(),seed%4,{model:0,hair:seed%8,hairColor:(seed>>>2)%10,skin:seed%4,gear:0,fit:[0,2,1,5,0,2],bag:0,jewel:0})
  if(late())yield
  const name=names[(seed>>>5)%names.length]
  const g=group(outside,q.x,floor(q.x,q.z),q.z,headingOf(Math.sin(q.a),Math.cos(q.a)));g.name='Kahtlane tüüp'
  g.add(actor)
  const hood=actor.userData.joints.head||actor.userData.joints.body;orb(hood,0x1d1f24,0,1.7,.09,.47,.56,.42);box(hood,0x1d1f24,0,1.5,-.13,.27,.1,.12) // the hood and a scarf up to the nose: the eyes are seen
  const tag=sign(g,name,0,2.15,0,1.2,.28,'#3a3d44','#f2f2f2',true)
  // B1504: shots, blows and cars hit him like a passer-by; he goes down and stays down.
  folk(g,{name,model:actor,talk:false,back:Infinity,hit:hitBy(k,g)})
  return {k,x:q.x,z:q.z,hx:q.x,hz:q.z,a:q.a,mode:'idle',until:0,kind,name,seed,g,actor,tag,bubble:null,said:'',talked:false,told:0}
}
function clear(c){if(own===c)own=null;dispose(c.g);cast.set(c.k,null)}
function say(c,text){
  if(c.said===text)return
  if(c.bubble){dispose(c.bubble);c.bubble=null}
  c.said=text
  if(text)c.bubble=sign(c.g,text,0,2.6,0,Math.min(4.4,.16*text.length+.6),.34,'#ffffff','#172537',true)
}
const lineOf=c=>calls[c.kind][(c.seed>>>7)%3]
// He turns to this player: the others are told, and if he was already after somebody else, this one is not bothered.
function pick(c,then){
  take(c.k,c,{where:()=>({x:c.x,z:c.z,m:c.talked?1:0}),ok(){own=c;c.mode='chase';c.talked=false;c.told=0;then?.()},no(){if(then&&busy(c.k))tellTaken(c.k,c.name)}})
}
// The talk: three answers, then they walk off and the next one comes after the usual wait.
function talk(c=own){
  if(!c||own!==c||c.talked)return
  c.talked=true;c.mode='back';update(c.k)
  releaseMouse()
  ui.choose(c.name+' · kahtlane tüüp','„'+lineOf(c)+'“',answers[c.kind].map(([label,id])=>[label,()=>settle(c,id)]),{who:c.g,sudden:true})
}
function settle(c,id){
  if(own!==c||c.settled)return
  c.settled=true
  const r=outcome(c.kind,id,stats.money,Math.random())
  last=r.text
  if(r.money){stats.money=Math.max(0,stats.money-r.money);sound.blip()}
  if(r.health)damage(r.health,null,c.kind==='tüli'?'Fists':'Knife')
  toast(r.text);net.update();leave(c)
}
// Off along the pavement, away from this player.
function leave(c,ran=false){c.last=parting(headingTo(c,p),ran);c.told=G.elapsed+1;finish(c.k,c,{m:c.last});nextAt=net.now()+wait()}

function gather(){
  const here=new Set(keysHere('s',see))
  for(const r of known('s'))if((r.gone?net.now()-r.gone<lies*1000:r.by)&&Math.hypot(r.x-p.x,r.z-p.z)<see)here.add(r.k)
  for(const [k,c] of cast)if(!here.has(k)&&(!c||c!==own&&Math.hypot(c.x-p.x,c.z-p.z)>keepTo)){if(c)clear(c);cast.delete(k)}
  for(const k of here)if(!cast.has(k)){
    const r=noteOf(k);if(r?.gone&&net.now()-r.gone>lies*1000)continue
    const {cx,cz}=parse(k),q=middle('s',cx,cz);if(!tileAt(q.x,q.z))continue
    casting={k,steps:cast1(k)};break // B1732: one square a frame
  }
}
const turn=sharer(1) // B1982
onFrame(321,dt=>{
  const v=dt>0?Math.hypot(p.x-lx,p.z-lz)/dt:0
  speed=v>30?0:speed*.6+v*.4;lx=p.x;lz=p.z
  if(p.room!=='city'||w.game){
    if(own)letGo(own.k,own)
    casting=null
    for(const [k,c] of cast){if(c)clear(c);cast.delete(k)}
    return
  }
  if(!nextAt)nextAt=net.now()+wait()/2
  // B1982: one begun is finished first.
  if(!casting&&G.elapsed>=look){look=G.elapsed+.5;gather()}
  if(casting&&turn.may()){
    const t=performance.now();begin();const {done,value}=casting.steps.next();turn.done(performance.now()-t)
    if(done){if(value!==undefined){cast.set(casting.k,value);look=0}casting=null}
  }
  let any=false
  for(const c of cast.values())if(c){any=true;live(c,dt)}
  if(!any&&!casting)return inTime(look-G.elapsed)
},{turn:()=>!own&&apart(cast.values(),p.x,p.z)})
function live(c,dt){
  const now=net.now(),r=noteOf(c.k),q=r?.by&&!r.gone&&whereIs(r.by),was={x:c.x,z:c.z}
  if(r!==c.rec){
    c.rec=r
    if(r&&own!==c&&Math.hypot(r.x-c.x,r.z-c.z)>(r.by&&!r.gone?3:.1)){c.x=r.x;c.z=r.z}
    lay(c.k,c.g,lies)
  }
  if(own===c&&!mine(c.k)){
    // Shot by somebody else in the middle of the talk: there is nobody left to answer.
    if(c.talked&&!c.settled)ui.hush()
    own=null;c.talked=c.settled=false;c.mode='idle';nextAt=now+wait()
  } // he fell, left, or is somebody else's by now
  if(isDown(c.g)){c.tag.visible=false;say(c,'');if(r?.gone&&now-r.gone>lies*1000)clear(c);return}
  if(r?.gone){
    const {a,ran,stays}=parted(r.m||0),s=now-r.gone
    if(s>stays*1000)return clear(c)
    Object.assign(c,strolled(r,a,s,1.4));say(c,ran&&s<3500?shout:'')
  }else if(own===c){
    if(c.settled||c.last!==undefined){if(G.elapsed>c.told){c.told=G.elapsed+1;finish(c.k,c,{m:c.last})}}
    else if(!c.talked){
      const ev=step(c,{x:p.x,z:p.z,speed,free:free()},dt,now)
      if(ev==='caught')talk(c)
      else if(ev==='dodged')leave(c,true)
      else if(c.mode==='back'){nextAt=now+30000;letGo(c.k,c);own=null;c.mode='idle'} // into a car or a house
    }else if(!ui.modal&&!c.settled&&Math.hypot(c.x-p.x,c.z-p.z)>4)leave(c) // the talk was closed and the player went on
  }else if(q){
    // After another player, on this page as on theirs; he stands while they talk.
    const d=Math.hypot(q.x-c.x,q.z-c.z)
    if(!(r.m&1)&&d>1.1){const k=Math.min(d-1.1,pace*dt)/d;c.x+=(q.x-c.x)*k;c.z+=(q.z-c.z)*k}
  }else if(lateFor(c.k)>0){
    const s=now-(c.off??=now);c.from??={x:c.x,z:c.z}
    if(s>OFF*1000)return clear(c)
    Object.assign(c,strolled(c.from,c.a,s))
  }else if(now>=nextAt&&!own&&free()&&Math.hypot(c.x-p.x,c.z-p.z)<8&&!(c.tried>G.elapsed)){c.tried=G.elapsed+3;pick(c)}
  if(!r?.gone)say(c,q&&now-r.at<3500?lineOf(c):'')
  const moved=Math.hypot(c.x-was.x,c.z-was.z)
  if(moved>.001)c.g.rotation.y=headingTo(was,c)
  else if(q)c.g.rotation.y=headingTo(c,q)
  c.g.position.set(c.x,G.indoor?floor(c.x,c.z):groundUnder(c,c.x,c.z),c.z)
  // B1551: the walkers' own gait (npc-motion.js) from where the figure stands, so the feet keep pace.
  stepNpc({position:c.g.position,userData:c.actor.userData},performance.now()/1000)
}
onPrompt(226.6,()=>{
  if(!free()||own&&own.talked)return false
  for(const c of cast.values()){
    if(!c||isDown(c.g)||noteOf(c.k)?.gone||Math.hypot(c.x-p.x,c.z-p.z)>=2.5)continue
    const label=c.name+' · kahtlane tüüp · räägi'
    if(busy(c.k))return ask('E',label,()=>tellTaken(c.k,c.name))
    return ask('E',label,()=>own===c?talk(c):own||pick(c,()=>talk(c)))
  }
  return false
})
const nearestOne=()=>[...cast.values()].filter(Boolean).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]
const show=c=>c&&{k:c.k,x:c.x,z:c.z,a:c.g.rotation.y,kind:c.kind,mode:c.mode,name:c.name,by:noteOf(c.k)?.by||0,talked:c.talked,down:isDown(c.g),said:c.bubble?c.said:'',gone:!!noteOf(c.k)?.gone,leg:c.actor.userData.joints?.legs?.[0]?.rotation.x??null}
testApi({shady:{get guy(){return show(own||nearestOne())},get list(){return [...cast.values()].filter(Boolean).map(show)},
  rate:()=>rate(labels(p.x,p.z),p.x),line:()=>last,rest(ms=0){nextAt=net.now()+ms},
  // For pictures (dev/facing.mjs): one in front of this player whoever's turn it is, on this page until somebody takes him.
  spawn(seed=7,kind){
    this.drop();const k=keysHere('s',1)[0],t=town.current(p.x,p.z),{cx,cz}=parse(k),at=t&&spot(seed,middle('s',cx,cz),t)
    if(cast.get(k))clear(cast.get(k))
    if(at)cast.set(k,whole(build(k,seed,at,kind)));return !!at},
  drop(){for(const [k,c] of cast){if(c)clear(c);cast.delete(k)}},
  answer(id){const c=own||nearestOne();if(!c)return;const go=()=>{c.talked=true;settle(c,id)};own===c?go():pick(c,go)},
  talk(){const c=own||nearestOne();if(c)own===c?talk(c):pick(c,()=>talk(c))}}})
