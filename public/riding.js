// B1800: riding. One or two horses of a herd (herds.js), three at a riding farm, wear a saddle: E beside one mounts, E again gets off. W trots, Shift
// gallops as long as it has breath, Z holds it to a walk, S stops, Space jumps (riding-rules.js). Who rides which, and where one was left, is
// in the shared state 'horse:<id>'; left alone it grazes a while and walks home. movement.js asks G.horse to move the rider.
import {T} from './art.js'
import {horse,horses,coats} from './horse-model.js'
import {onward} from './horse-gait.js'
import {step,fresh,onHorse,ride,key,wandering,wind} from './riding-rules.js'
import {herds,hold,whereIs,near} from './herds.js'
import {tintOf} from './herds-art.js'
import {clop} from './horse-rider.js'
import {neigh,snort,hoof} from './horse-sound.js'
import {inside} from './shapes.js'
import {nearby} from './shoulder.js'
import {vehicleSolids} from './rides.js'
import {toast} from './hud.js'
import {G,scene,camera,onFrame,onPrompt,testApi,ask,p,w,net,town,floor,roof,distance,down} from './game.js'

const names=h=>h.names??=Array.from({length:h.n},(_,i)=>h.id+'/'+i)
const online=by=>by===net.id||net.players.some(q=>q.id===by)
const at={},home={x:0,z:0}
let me=null // the one under me: {id, coat, h: [x,z] its home, s: the state of riding-rules.js}
let let_go=null // left a moment ago, till the shared state says so
// Where horse id is when it is not at home: null at home, false while someone rides it.
function out(id,into){
  if(me?.id===id)return false
  const s=let_go?.id===id&&G.elapsed<let_go.until?let_go:net.state[key(id)]
  if(!s)return null
  if(s.by!==undefined&&online(s.by))return s.by===net.id?null:false
  home.x=s.h[0];home.z=s.h[1];return wandering(s,home,net.now(),into)
}
// Horses of their own place, for one player alone (horse-thief.js): functions giving {id, coat, x, z, a, does, h, label, offer}.
export const singles=[]
// ---- The saddled ones close by, each a figure of its own with its tack; the herd leaves them out.
const figures=new Map(),range=near-10
hold((h,i)=>{
  if(i>=h.saddles||w.game)return false
  const id=names(h)[i];return figures.has(id)||out(id,at)!==null
})
function show(id,coat,q,dt){
  let f=figures.get(id)
  if(!f){f={o:horse(scene,coat),phase:Math.random(),a:q.a,x:q.x,z:q.z,v:0,graze:0};figures.set(id,f)}
  f.seen=true
  const way=Math.hypot(q.x-f.x,q.z-f.z),v=dt>0&&way<3?way/dt:0
  f.v+=(v-f.v)*Math.min(1,dt*6);if(way<3)f.phase=onward(f.phase,f.v,way);f.x=q.x;f.z=q.z
  f.a+=Math.atan2(Math.sin(q.a-f.a),Math.cos(q.a-f.a))*Math.min(1,dt*2.5)
  f.graze+=((q.does==='graze'&&!town.onRoad(q.x,q.z)?1:0)-f.graze)*Math.min(1,dt*2)
  f.o.position.set(q.x,floor(q.x,q.z),q.z);f.o.rotation.y=f.a
  const u=f.o.userData;how.graze=f.graze;how.t=G.elapsed+f.phase*0;u.show(f.v<.12?0:f.v,f.phase,how);u.rein(null);if(f.v>.2)clop(u,q.x,q.z)
}
const how={graze:0,t:0},close=q=>Math.abs(q.x-camera.position.x)<range&&Math.abs(q.z-camera.position.z)<range
// On its straight way home it is not seen going through a house.
const housed=q=>nearby(G.walls,q.x,q.z,1).some(b=>b.h>floor(q.x,q.z)+1.6&&inside(b,q.x,q.z,.5))
// The horses in the shared state. B1837: found again only when a new state has come (net.js puts a new object there), not
// among every parked ride and thing of the city each frame.
let state=null,keys=[]
function roaming(){
  if(net.state!==state){state=net.state;keys=Object.keys(state).filter(k=>k.startsWith('horse:'))}
  return keys
}
let offer=null
onFrame(478,dt=>{
  offer=null
  for(const f of figures.values())f.seen=false
  if(horses()&&!w.game&&p.room==='city'){
    let best=2.7
    const see=(id,coat,q,h,mine=true,label='')=>{if(!close(q))return;show(id,coat,q,dt);if(!mine)return;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best&&Math.abs(floor(q.x,q.z)-p.y)<2){best=d;offer={id,coat,h,label,x:q.x,z:q.z,a:figures.get(id).a}}}
    for(const h of herds())if(h.saddles&&close(h))for(let i=0;i<h.saddles;i++){
      const id=names(h)[i],q=out(id,at);if(q!==null)continue
      whereIs(h,i,at);if(at.does==='lie')at.does='stand';see(id,tintOf(h,i),at,[h.x,h.z])
    }
    let own=null
    for(const f of singles){const q=f();if(!q)continue;own=q;if(out(q.id,at)===null)see(q.id,q.coat,q,q.h,q.offer,q.label)}
    for(const k of roaming()){const s=net.state[k],q=s&&out(s.id,at);if(q&&!(q.does==='walk'&&housed(q))){const single=s.id.startsWith('kuldar');see(s.id,s.coat,q,s.h,!single||s.id===own?.id&&own.offer,single?own?.label:'')}}
  }
  for(const [id,f] of figures)if(!f.seen){f.o.removeFromParent();f.o.userData.horse.parts.length=0;f.o.userData.mesh.skeleton.dispose();figures.delete(id)}
  // Put on foot by something else (the hospital, an arrest): the horse stays where they parted.
  if(me&&!onHorse(p.ride)){const s=me.s;leave({x:s.x,z:s.z,a:s.a})}
})
// ---- On and off.
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry&&!p.swimming&&!down()&&!G.boat&&!G.heli&&!G.passenger&&!G.rescue
let asked=false
export function mount(q){
  if(asked||!free()||!q)return
  asked=true;words.delete(q.id)
  net.change({[key(q.id)]:{id:q.id,x:q.x,z:q.z,a:q.a,at:Math.round(net.now()),by:net.id,coat:q.coat,h:q.h}},()=>{
    asked=false;if(!free())return release(q,q)
    const y=floor(q.x,q.z);me={id:q.id,coat:q.coat,h:q.h,s:fresh(q.x,y,q.z,q.a)};let_go=null
    Object.assign(p,{ride,color:q.coat+1,x:q.x,y,z:q.z,a:q.a,speed:0,moving:false,wear:0,tyres:0});G.vy=0;G.vehicleLook=0;net.update()
    if(Math.random()<.5)neigh(0,true);else snort(0,true)
    if(!told){told=true;toast('W traav · Shift galopp · Z samm · Space hüpe · E maha')}
    for(const f of onMount)f(q.id)
  },()=>{asked=false;toast('Hobune astus eest ära · proovi uuesti')})
}
let told=false
export const onMount=new Set(),onLeave=new Set()
// Somebody else's change of the city may come first and then the server refuses mine: said again a few times, the last word for each horse.
const words=new Map()
function put(id,v){const busy=words.has(id);words.set(id,{v,tries:8});if(!busy)say(id)}
function say(id){
  const o=words.get(id);if(!o)return
  net.change({[key(id)]:o.v},()=>{if(words.get(id)===o)words.delete(id);else say(id)},()=>{
    if(words.get(id)===o&&--o.tries<=0)words.delete(id);else setTimeout(say,120+Math.random()*300,id)
  })
}
const release=(q,to)=>put(q.id,{id:q.id,x:to.x,z:to.z,a:to.a,at:Math.round(net.now()),coat:q.coat,h:q.h})
function leave(to){
  const q=me;me=null
  let_go={id:q.id,x:to.x,z:to.z,a:to.a,at:net.now(),h:q.h,coat:q.coat,until:G.elapsed+4}
  release(q,to);for(const f of onLeave)f(q.id,to)
}
// Straight back to where it lives (horse-thief.js).
export function sendHome(id){if(let_go?.id===id)let_go=null;if(net.state[key(id)]||words.has(id))put(id,null)}
// Off to the left, or where there is room (rides.js dismount calls it too).
export function off(crash=false){
  if(!onHorse(p.ride))return
  const s=me?.s||{x:p.x,z:p.z,a:p.a}
  p.ride='';p.speed=0;p.color=undefined;G.vehicleLook=0
  if(me)leave({x:s.x,z:s.z,a:s.a})
  const walls=nearby(G.walls,s.x,s.z,4),wide=[[-1.05,0],[1.05,0],[0,1.9],[0,-2.2]].find(([l,b])=>{const x=s.x+Math.cos(s.a)*l+Math.sin(s.a)*b,z=s.z-Math.sin(s.a)*l+Math.cos(s.a)*b;return !walls.some(o=>o.h>p.y+.4&&inside(o,x,z,.35))})||[0,0]
  p.x=s.x+Math.cos(s.a)*wide[0]+Math.sin(s.a)*wide[1];p.z=s.z-Math.sin(s.a)*wide[0]+Math.cos(s.a)*wide[1];p.y=floor(p.x,p.z);G.vy=0
  if(crash)p.fall=net.now()
  net.update()
}
G.horseOff=off
onPrompt(78.3,()=>onHorse(p.ride)&&(Math.abs(p.speed||0)<3?ask('E','Tule sadulast maha',()=>off(),true):true))
onPrompt(179,()=>offer&&free()&&ask('E','Istu sadulasse · '+(offer.label||coats[offer.coat].name+' hobune'),()=>mount(offer)))
// ---- Ridden: movement.js asks each frame with what the keys say.
let walls=[],cars=[],told2=0
const env={hard:false,
  height:(x,z)=>floor(x,z,p.y+1.2),
  deep:(x,z)=>!!town.water(x,z,.5),
  blocked(x,z,y){
    for(const b of walls)if(!b.key&&b.h>y&&!(b.base>y+1.9)&&inside(b,x,z,.32)&&roof(b,x,z)>y)return true
    // A car that has come over the horse holds nothing: it could never step out of it.
    for(const b of cars)if(b.h>y&&!(b.base>y+1.9)&&inside(b,x,z,.35)&&!(me&&inside(b,me.s.x,me.s.z,.35)))return true
    return false
  }}
G.horse=(dt,{forward,side,sprint,walk,jump,shut})=>{
  if(!onHorse(p.ride))return false
  if(!me){p.ride='';return false}
  const s=me.s
  // Moved by something else: a warp, a push.
  if(Math.hypot(p.x-s.x,p.z-s.z)>.5){s.x=p.x;s.z=p.z;s.y=floor(p.x,p.z);s.air=-1}
  s.a=p.a
  walls=nearby(G.walls,s.x,s.z,6);cars=vehicleSolids();env.hard=town.onRoad(s.x,s.z)
  const was=s.winded,what=step(s,shut?still:Object.assign(input,{forward,side,run:sprint,walk,jump}),dt,env)
  Object.assign(p,{x:s.x,y:s.y,z:s.z,a:s.a,speed:s.speed});p.moving=Math.abs(s.speed)>.1;G.vy=0;G.grounded=s.air<0;p.swimming=false
  G.breath=s.stamina
  if(what==='refuse'){snort(0,true);G.shake=Math.max(G.shake||0,.12)}
  else if(what==='jump')snort(0,true)
  else if(what==='land'){hoof(env.hard,0,true);G.shake=Math.max(G.shake||0,.16)}
  if(s.winded&&!was&&G.elapsed>told2){told2=G.elapsed+40;toast('Hobune on hingeldamas · lase tal traavida')}
  return true
}
const input={},still={forward:0,side:0}
export const riding=()=>me
export const breath=()=>onHorse(p.ride)&&me?me.s.stamina:null
testApi({riding:{get me(){return me&&{id:me.id,coat:me.coat,...me.s}},get offer(){return offer},mount:()=>mount(offer),off,figures:()=>[...figures.keys()],wind,out:id=>out(id,{}),
  near:()=>{const s=me?.s;return s&&{walls:walls.filter(b=>inside(b,s.x,s.z,1.6)).map(b=>({x:b.x,z:b.z,h:b.h,base:b.base,key:b.key})),cars:cars.filter(b=>inside(b,s.x,s.z,1.6)).map(b=>({x:b.x,z:b.z,h:b.h})),y:s.y}}}})
