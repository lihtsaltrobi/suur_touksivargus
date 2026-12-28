// B1528: a player on foot no longer walks through people. After the step (movement.js, frame 220) the player is
// pushed out of the passers-by, tourists, buskers, stall keepers and officers around (jostle-rules.js); a free
// walker steps aside like after a light car bump (movement.js contacts) and may call out in a bubble. Other
// players already keep apart in movement.js spacePeople, which never moves a remote avatar. Only the people
// within a few metres are gathered, five times a second; nothing here runs in a vehicle, a seat, a game room,
// on the loading screen or while the player is down or away.
import {sign,dispose} from './art.js'
import {inside} from './city.js'
import {nearby} from './shoulder.js'
import {slide} from './physics.js'
import {standing} from './local-npcs.js'
import {bystanders,sweep} from './bystanders.js'
import {met} from './valka.js' // B1519
import {gather,near,shoulder,closing,reaction,line,away,SCAN,EVERY,QUIET,WALL} from './jostle-rules.js'
import {loading} from './loading.js'
import {G,onFrame,testApi,p,w,net,town,copter,floor,roof,down} from './game.js'
import {toward,linearRate} from './frame-rules.js'

const velocityRate=linearRate(12)
const {chases,reactions}=G

// {walker} for a tile walker (free while it is not talking), {actor} for anyone else (they only block).
let around=[],next=0,swept=0,sx=0,sz=0,lx=NaN,lz=NaN,vx=0,vz=0
const found=[],people=[],heard=new Map(),bubbles=[],log=[],last={x:0,z:0}
const off=()=>w.game||p.ride||p.seat||G.passenger||G.heli||G.boat||copter.flying||G.rescue||G.push||p.away||down()||loading()
// Whether an object still hangs in a scene (a disposed figure is cut loose from it).
const attached=o=>{while(o.parent)o=o.parent;return !!o.isScene}
function collect(){
  around=gather(town.tiles.values(),p.x,p.z,SCAN,found).map(walker=>({walker,actor:walker.actor,key:walker.id,x:0,y:0,z:0}))
  const fixed=(actor,key=null)=>{
    const e=actor.matrixWorld.elements
    if(near({x:e[12],z:e[14]},p.x,p.z,SCAN))around.push({actor,key,x:0,y:0,z:0})
  }
  for(const o of G.officers)fixed(o)
  for(const chase of chases.values())for(const o of chase.officers)fixed(o)
  for(const o of standing(p.x,p.z,SCAN))fixed(o.actor)
  for(const b of bystanders){
    if(!attached(b.actor)){bystanders.delete(b);continue}
    if(b.actor.visible&&!b.actor.userData.laid)fixed(b.actor,b.quiet?null:b.actor)
  }
  const now=net.now()/1000
  for(const [key,at] of heard)if(now-at>=QUIET)heard.delete(key)
}
// The bubble over someone who calls out, gone after two seconds.
function call(actor,text,now){
  if(bubbles.length>=3)return
  const mesh=sign(actor,text,0,2.35,0,Math.min(3,.17*text.length+.6),.38,'#ffffff','#172537',true)
  bubbles.push({mesh,actor,until:now+2.2})
  log.push({text,at:now});if(log.length>8)log.shift()
}
function fade(now){
  for(let i=bubbles.length-1;i>=0;i--){
    const b=bubbles[i]
    if(now<b.until&&b.actor.visible&&!w.game)continue
    if(attached(b.actor))dispose(b.mesh)
    bubbles.splice(i,1)
  }
}
// A free walker steps (or staggers) back along -n; movement.js contacts() eases it there and back onto its route.
function aside(o,nx,nz,step,duration){
  const v=o.actor.position,angle=away(nx,nz),origin={x:v.x,z:v.z,y:floor(v.x,v.z)}
  const end=slide({...origin},angle,step,nearby(G.walls,v.x,v.z,3))
  reactions.set(o.id,{at:net.now(),x:v.x,z:v.z,angle,hard:false,duration,distance:step,origin,end,pose:null})
}
function jostle(dt){
  const now=net.now()/1000,clock=performance.now()/1000
  if(bubbles.length)fade(now)
  if(clock>=swept){swept=clock+2;sweep(attached)}
  if(off()){lx=NaN;around.length=0;return}
  if(clock>=next||Math.abs(p.x-sx)>2||Math.abs(p.z-sz)>2){next=clock+EVERY;sx=p.x;sz=p.z;collect()}
  // The player's velocity, smoothed over a few frames (the foot clock moves in whole steps).
  const moved=Math.hypot(p.x-lx,p.z-lz),stepped=moved<3
  if(stepped&&dt>0){
    const k=toward(velocityRate,dt) // B1052: the same at any frame rate
    vx+=((p.x-lx)/dt-vx)*k;vz+=((p.z-lz)/dt-vz)*k
  }else vx=vz=0
  people.length=0
  for(const o of around){
    if(!o.actor.visible||o.actor.carried)continue // B1922: not Härra Arvo on somebody's back (care.js)
    if(o.walker){const v=o.actor.position;o.x=v.x;o.y=v.y;o.z=v.z}
    else{const e=o.actor.matrixWorld.elements;o.x=e[12];o.y=e[13];o.z=e[14]}
    if(near(o,p.x,p.z,.7+(stepped?moved:0)))people.push(o) // also those a long step went past
  }
  if(people.length){
    let walls
    const blocked=(x,z)=>(walls||=nearby(G.walls,p.x,p.z,4)).some(b=>b.h>p.y+.32&&inside(b,x,z,WALL)&&roof(b,x,z)>p.y+.32)||
      G.props.some(b=>b.h>p.y+.32&&inside(b,x,z,WALL))
    for(const {q,nx,nz} of shoulder(p,people,blocked,p.a,stepped?last:null)){
      const o=q.walker,free=!!o&&!o.talking,r=reaction(closing(vx,vz,nx,nz),free,heard.get(q.key),now)
      if(r.step&&!reactions.has(o.id))aside(o,nx,nz,r.step,r.duration)
      if(r.shout&&q.key!==null&&!(o&&o.talking)){heard.set(q.key,now);call(q.actor,line(o?o.id:'b'+q.x.toFixed(0),now,o?.lang),now);if(o?.lang==='lv')met()}
    }
  }
  lx=last.x=p.x;lz=last.z=p.z
}
onFrame(223,jostle)
testApi({jostle:{get near(){return around.length},get shouts(){return log.slice()},get speed(){return Math.hypot(vx,vz)},
  get bubbles(){return bubbles.map(({mesh,until})=>{const e=mesh.matrixWorld.elements;return {x:e[12],y:e[13],z:e[14],until,shown:mesh.visible&&!!mesh.parent}})}}})
