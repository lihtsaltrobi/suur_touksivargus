// B1638: people getting off and on the buses, trolleybuses, trams, coaches and regional trains near the player, and the
// foot passengers of a ferry at its quay. Who walks where is in transit-folk-rules.js; a walker's look follows from its
// seed, so every player sees the same person.
import {apart} from './turn-rules.js'
import {T,group,walkerSteps,dispose} from './art.js'
import {begin} from './build-steps.js'
import {stand} from './bystanders.js'
import {folk,isDown} from './folk.js'
import {wardrobe} from './crowd.js'
import {stepNpc,poseDue} from './npc-motion.js'
import {atStop,stopsOf,doorsAt,atBerth} from './transit-folk-rules.js'
import {seaLevel,ships} from './ferry.js'
import {walkOn} from './platform-rules.js'
import {isTrain} from './trainride-rules.js'
import {onFrame,testApi,p,w,net,town,outside,distance,floor,seldom} from './game.js'

const sight=160,poles=new Map()
let crowd=null,list=[],making=null
// The pole of stop i of line r, if its tile is in and has one within 18 m of the doors.
function pole(r,i){
  const key=r.index+':'+i
  const had=poles.get(key),t0=net.now()
  if(had&&(had.at||t0<had.until))return had.at
  const d=doorsAt(r,i)[0];if(!d)return null
  const t=town.current(d.ox,d.oz);if(!t?.platforms)return null
  let best=null,gap=18
  for(const q of t.platforms){const g=Math.hypot(q.x-d.ox,q.z-d.oz);if(g<gap){gap=g;best={x:q.x,z:q.z}}}
  poles.set(key,{at:best,until:t0+3000});return best // B2443: none yet is asked again: the tile may still be building, and the other pages have it
}
// B2443: the people of a bus somebody takes go their own ways from now on (bus-take.js): [{actor, on: who was getting on, out: who came out of it}],
// out of this crowd for good.
const given=new Set()
export function handOver(id){
  const out=[];if(given.size>40)given.clear();given.add(id);if(!crowd)return out
  for(const [k,o] of crowd.people)if(k.startsWith(id+':')){crowd.people.delete(k);if(isDown(o.actor)){o.actor.removeFromParent();continue}out.push({actor:o.actor,on:k.includes(':on:')})}
  return out
}
function gather(){
  const now=town.transit.clock?.()??net.now()/1000,trains=town.transit.clock?.(true)??now,out=[]
  for(const v of town.transit.live){
    if(given.has(v.id))continue
    if(Math.hypot(v.x-p.x,v.z-p.z)>sight+60)continue
    for(const i of stopsOf(v))for(const q of atStop(v.r,v.dep,i,isTrain(v.kind)?trains:now,pole(v.r,i)))if(Math.hypot(q.x-p.x,q.z-p.z)<sight)out.push(v.k.rail?{...q,rail:doorsAt(v.r,i)[0]}:q)
  }
  const t=net.now()/1000
  for(const s of ships()){
    if(s.doing!=='kai'||distance(s)>sight+s.length)continue
    for(const q of atBerth(s,t))if(Math.hypot(q.x-p.x,q.z-p.z)<sight)out.push({...q,ship:s})
  }
  return out
}
function draw(t){
  list=gather()
  const seen=new Set();let made=false
  if(making&&!list.some(q=>q.id===making.id))making=null
  for(const q of list){
    if(seen.has(q.id))continue
    seen.add(q.id)
    let o=crowd.people.get(q.id)
    if(!o){
      // B1982: one at a time, a millisecond a frame, out of the scene: a stop's ten were all made in the frame it came near.
      if(made||making&&making.id!==q.id)continue
      made=true
      if(!making){const look=q.seed%48;making={id:q.id,steps:walkerSteps(new T.Group(),look%4,wardrobe(look),true)}}
      begin();const {done,value}=making.steps.next();if(!done)continue
      making=null;crowd.g.add(value);o={actor:stand(value),posed:null}
      folk(o.actor,{name:'Reisija',lines:['Buss jäi jälle hiljaks.','Kas sul pilet on ostetud?']}) // B1920
      crowd.people.set(q.id,o)
    }
    // B1813: off and on a train: on the platform's plane, across the gap too, and not off its back.
    const deck=!q.ship&&q.rail&&walkOn(town.current(q.x,q.z)?.decks,q.x,q.z,q.rail)
    if(deck){q.x=deck.x;q.z=deck.z}
    const ground=deck?deck.y:floor(q.x,q.z,o.actor.position.y||undefined)
    const y=q.deck!=null&&q.ship?Math.max(ground,ground+(seaLevel()+q.ship.deck-ground)*q.deck):ground
    o.actor.position.set(q.x,y,q.z);o.actor.rotation.y=q.a
    if(poseDue(t,o.posed,q.seed,q.x,q.z,p.x,p.z)){o.posed=t;stepNpc(o.actor,t,q.seed%100*.07)}
  }
  for(const [id,o] of crowd.people)if(!seen.has(id)&&!isDown(o.actor)){o.actor.removeFromParent();crowd.people.delete(id)}
}
onFrame(342.6,()=>{
  const on=p.room==='city'&&!w.game&&!!town
  if(on&&!crowd)crowd={g:group(outside),people:new Map()}
  if(crowd&&!on){dispose(crowd.g);crowd=making=null;list=[];return seldom}
  if(crowd)draw(net.now()/1000)
  if(poles.size>4000)poles.clear()
},{turn:()=>apart(list,p.x,p.z)}) // B1982: near the player they walk in every picture
testApi({transitFolk:{get list(){return list.map(({ship,...q})=>q)},get drawn(){return crowd?crowd.people.size:0},
  get standing(){return town?town.transit.live.filter(v=>v.state==="wait").map(v=>({id:v.id,kind:v.kind,x:v.x,z:v.z,a:v.a,wait:v.wait})):[]}}})
