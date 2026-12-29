// B2071: seeing a home before one buys it, the page's side (rules: showing-rules.js; the server decides: server/msg/showing.mjs).
// The time is agreed on in the portal (portal.js). The broker waits at the home's street door, lets one in, goes ahead and
// tells about the rooms; the home may be bought on the spot. A friend at the door may come along (homelock.js visit).
import * as R from './showing-rules.js'
import {pedestrian,dispose,group} from './art.js'
import {bubble,clearBubbles} from './chats-bubble.js'
import {enter,exit} from './rooms.js'
import {asking} from './question.js'
import {toast} from './hud.js'
import {ping} from './sound.js'
import {viewing} from './homelock.js'
import {folk} from './folk.js'
import {byId,starter} from './plugins/maakler/rules.js'
import {homes as houses,toHome} from './luxury-rules.js' // B2074
import {doorOfHouse} from './luxury-room.js'
import {levelAt} from './luxury-kit.js'
import {catalog,bounds} from './plugins/home/layout.js'
import {onSetup,onUi,onFrame,testApi,G,p,w,net,plugins,outside,ui,distance} from './game.js'

let booked=null,got=null,asked=0,told='',waiting=null,said=false,tour=null
const heard=[] // who draws the agreement (estate.js)
export const onShowing=f=>heard.push(f)
export const booking=()=>booked&&R.stateOf(booked,net.now())!=='late'?booked:null
export const state=()=>R.stateOf(booking(),net.now())
export const agree=(id,wait)=>net?.online?net.send({showing:{book:id,wait}}):toast('Ühendus puudub')
export const callOff=()=>net.send({showing:{cancel:true}})
// What the listing and the door say about the agreement.
export function when(){
  const b=booking();if(!b)return ''
  const now=net.now();return now<b.from?'Maakler jõuab ukse juurde '+R.minutes(b.from-now)+' min pärast':'Maakler ootab ukse juures veel '+R.minutes(b.until-now)+' min'
}
const lead=l=>{const d=l.house?doorOfHouse(houses[l.house]):l;w.destination={x:d.x,z:d.z,label:l.title}}
function receive(m){
  if('booked' in m){
    booked=m.booked;got=net.id;told=''
    if(m.fresh&&booked){ping();lead(byId[booked.id]);toast('Kokku lepitud · '+byId[booked.id].street+' · '+when())}
  }
  if(m.in){
    const l=byId[m.in.id],game=plugins.find(g=>g.id==='maakler');if(!l||!game||w.game)return
    viewing(l.id,m.in.tag)
    game.pickGuest({id:l.id,show:{ends:m.in.ends,host:null}});enter(game)
  }
  if(m.end){
    if(w.game&&tour){exit();if(m.end==='bought'){const id=m.id;setTimeout(()=>w.estateGo?.(id),400)}else toast('Vaatamine sai läbi · '+R.bye)}
  }
  if(m.error)toast(m.error)
  for(const f of heard)f()
}
// At the door: whether the broker lets one in now.
export function comeIn(){
  if(p.ride||p.seat||p.carry)return toast('Tule enne sõidukilt maha')
  net.send({showing:{enter:true}})
}
const still=at=>{at.moving=false;return at} // while they ask, the broker stays where they are and says nothing else
function figure(parent,x,y,z,a){
  const o=pedestrian(parent,R.broker.look,R.broker.profile,true);o.position.set(x,y,z);o.rotation.y=a;return o
}
// The broker at the street door, beside it and facing the street, while the agreement holds and the player is near.
export function atDoor(d,id){
  const on=!!d&&state()==='now'&&p.room==='city'&&distance(d)<60
  if(waiting&&(!on||waiting.id!==id)){dispose(waiting.o);waiting=null}
  if(!on||waiting)return
  const c=Math.cos(d.a),s=Math.sin(d.a),lx=1.3,lz=-.3,o=figure(outside,d.x+c*lx+s*lz,d.y,d.z-s*lx+c*lz,d.a+Math.PI)
  folk(o,{name:R.broker.name,talk:false});waiting={o,id};said=false
}
// The one who waits lets in also when the player walks up to them and not to the door.
export const besideBroker=id=>waiting?.id===id&&distance(waiting.o.position)<1.7
export const touring=()=>tour&&tour.l.id
// ---- Inside. The room (plugins/maakler) calls this with {ends, host}: host is the player whose showing it is, null for one's own.
function guideRoom(world,l,{ends,host}){
  // B2074: a house stands at its place in the world and is known in its own frame, floor by floor.
  const H=houses[l.house],mine=q=>H?{...toHome(H,q.x,q.z),a:q.a-H.at.a}:q,level=q=>H?levelAt(H,(q.y??0)-H.at.y):0,home=H?group(world.root,H.at.x,H.at.y,H.at.z,H.at.a):world.root
  const at=mine(world.p),walk=R.follow(l,starter(l).items.filter(q=>!catalog[q.t].flat).map(q=>({x:q.x,z:q.z,f:q.f||0,...bounds(q)})),at.x+.7,at.z-1.2),o=figure(home,at.x+.7,0,at.z-1.2,Math.PI),talk=R.guide(l)
  let hurried=false,facing=Math.PI
  tour={l,o,get left(){return talk.left},get done(){return talk.done}}
  // B2072: what one may ask, and the haggling (broker-talk.js).
  const offer=()=>{clearBubbles(o);world.broker?.about(l.id,o)}
  return {
    tick(dt){
      const who=host==null?world.p:net.players.find(q=>q.id===host&&q.room===world.p.room)||world.p,f=level(who),lead=mine(who),now=net.now(),me=mine(world.p),q=asking()?still(walk.at):walk.step(lead.x,lead.z,lead.a,dt,f)
      o.position.x=q.x;o.position.z=q.z;if(H)o.position.y=q.y
      const turn=Math.atan2(Math.sin(q.a-facing),Math.cos(q.a-facing));facing+=turn*Math.min(1,dt*7);o.rotation.y=facing
      o.userData.animate(G.elapsed,q.moving)
      const line=asking()?'':now>ends-R.warn&&!hurried?(hurried=true,R.hurry):talk.tick(lead.x,lead.z,now,f)
      if(line)bubble(o,line,1.4+line.length*.062,o,true,true)
      if(host==null&&Math.hypot(me.x-q.x,me.z-q.z)<3.2&&(!H||Math.abs(world.p.y-H.at.y-q.y)<1.5))world.prompt('E','Räägi maakleriga · osta',offer)
      return 'Vaatamine · '+l.title+' · '+R.minutes(ends-now)+' min · uks viib välja · X lahku'
    },
    exit(){clearBubbles(o);tour=null}
  }
}
onSetup(()=>{net.onShowing=receive;w.showGuide=guideRoom})
onUi(61.5,()=>{
  if(net?.online&&got!==net.id&&Date.now()>asked){asked=Date.now()+5000;net.send({showing:{view:true}})}
  const s=state();if(s==='now'&&told!=='now'&&told!==''){ping();toast('Maakler on kohal · '+byId[booked.id].street)}
  if(s)told=s
})
onFrame(486,()=>{
  if(!waiting?.o.visible||p.room!=='city')return
  waiting.o.userData.animate(G.elapsed,false)
  if(!said&&distance(waiting.o.position)<7){said=true;bubble(waiting.o,R.waiting[waiting.id.length%2],4,waiting.o,true)}
})
testApi({showing:{agree,callOff,comeIn,when,state,get booked(){return booked},get waiting(){return waiting&&{x:waiting.o.position.x,z:waiting.o.position.z,visible:waiting.o.visible}},
  get tour(){return tour&&{id:tour.l.id,left:tour.left,done:tour.done,x:tour.o.position.x,y:tour.o.position.y,z:tour.o.position.z}}}})
