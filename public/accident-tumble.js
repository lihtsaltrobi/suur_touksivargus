// B2329: a car of the traffic that is hit goes by the compiled physics (topple-core.js), as a parked one does (rides.js): it slides, takes
// along what it meets and may end up on its side or its roof. The accident's record (accident.js) says how it was struck (v), so every
// page sends it off at once; the page that struck it then tells its whole way (fell) and the others go over to that one.
import {T} from './art.js'
import {hulls} from './thing-rules.js'
import {masses} from './mass-rules.js'
import {tumble,meetable,ready} from './topple.js'
import {adopt} from './topple-steps.js'
import {body,rideForm,yawed,decode,sample,pose,limits} from './topple-rules.js'
import {sliding} from './physics.js'
import {tell} from './things.js'
import * as sound from './sound.js'
import {G,p,w,net} from './game.js'

export const able=type=>ready()&&!w.game&&hulls[type]?.size[0]>1.3&&!!masses[type]
const round=n=>Math.round(n*1000)/1000
const still=pose(),before=pose(),turn=new T.Quaternion(),straight=new T.Quaternion(),middle=new T.Vector3()
const nose=([x,y,z,w],was)=>{const dx=-2*(x*z+y*w),dz=2*(x*x+y*y)-1;return Math.hypot(dx,dz)<.2?was:Math.atan2(-dx,-dz)}
export const upright=q=>1-2*(q.x*q.x+q.z*q.z)>.85

// The car as a body where it is drawn now. share(rec,move): puts where it ended into the room state.
function solid(rec,share){
  const {position,quaternion:o}=rec.car.actor,form=rideForm(rec.type)
  const b=body({kind:rec.type,kg:masses[rec.type].kg,made:'body',form,at:middle.set(0,form.com,0).applyQuaternion(o).add(position).toArray(),q:o.toArray(),reach:limits.ride})
  const from=b.p.map(round);b.own='crash:'+rec.id // it does not meet itself
  b.ref={x:from[0],y:from[1],z:from[2],wreck:rec.id}
  b.begin=(way,at)=>{rec.live={way,at,seen:0,guess:!share,from:Math.round(net.now()-(G.elapsed-at)*1000)}}
  b.done=()=>{
    const f=rec.live;if(!share||!f||f.way!==b.live)return // hit again meanwhile: that tumble tells where it ends
    const e=b.way.rows.at(-1)
    share(rec,{x:round(e[1]),z:round(e[3]),a:round(nose(e.slice(4,8),rec.a)),fell:{at:f.from,from,way:b.code}})
  }
  return b
}
const off=(b,v)=>{b.v=[v[0],.1,v[1]];b.w=[0,v[2],0];b.moving=b.woke=true;return b}
// Struck by this page's player: v, its speed over the ground and how fast it turns.
// roll: a check's way of turning one over (rad/s along its length).
export function send(rec,v,share,roll=0){
  const b=off(solid(rec,share),v);if(roll){b.v[1]=3;b.w[0]=-Math.sin(rec.a)*roll;b.w[2]=-Math.cos(rec.a)*roll}
  tumble([b],null,moved=>{for(const b of moved)b.done();tell()})
}
// Struck by another: by this page's own reckoning until told.
export function guess(rec,v){tumble([off(solid(rec,null),v)],null,()=>{},{others:false})}
// The whole way, as the one who struck it tells it; age: s since the blow.
export function told(rec,age){
  const f=rec.fell,way=decode(f.way,{x:f.from[0],y:f.from[1],z:f.from[2]});if(!way)return
  const live=rec.live
  if(live?.guess){live.guess=false;live.way=adopt(live.way,way,G.elapsed-live.at)}
  else rec.live={way,at:G.elapsed-Math.max(0,age),seen:age}
}
// Draws it where it is on its way, and says how fast it still goes, for one who hits it again (physics.js drive()).
export function draw(rec){
  const {live,car:{actor}}=rec,t=G.elapsed-live.at,form=rideForm(rec.type),q=actor.position
  sample(live.way,Math.max(0,t-.05),before);sample(live.way,t,still,live.seen);live.seen=t
  if(still.hit>1.6){const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<40)sound.thud(Math.min(6,still.hit*.7)-d*.1)}
  turn.set(still.q[0],still.q[1],still.q[2],still.q[3])
  actor.rotation.order='YXZ';actor.quaternion.copy(turn)
  q.set(still.p[0],still.p[1],still.p[2]).sub(middle.set(0,form.com,0).applyQuaternion(turn))
  if(still.done||t<=0)sliding.delete(rec.car)
  else{const a=nose(still.q,0)-nose(before.q,0);sliding.set(rec.car,{vx:(still.p[0]-before.p[0])*20,vz:(still.p[2]-before.p[2])*20,w:Math.atan2(Math.sin(a),Math.cos(a))*20})}
}
// Cleared: one that lies is set on its wheels before it drives off, in RIGHT s. True once it stands.
const RIGHT=1.4
export function righted(rec,dt,height){
  const {car:{actor}}=rec
  if(rec.right===undefined){
    if(upright(actor.quaternion)&&Math.abs(actor.position.y-height)<.3){rec.live=null;return true}
    rec.right=0;rec.lay=actor.quaternion.clone();rec.lift=actor.position.y
  }
  rec.right=Math.min(1,rec.right+dt/RIGHT)
  const e=rec.right*rec.right*(3-2*rec.right),s=yawed(rec.a)
  actor.quaternion.copy(rec.lay).slerp(straight.set(s[0],s[1],s[2],s[3]),e)
  actor.position.y=rec.lift+(height-rec.lift)*e+Math.sin(e*Math.PI)*.35
  if(rec.right<1)return false
  rec.right=undefined;rec.live=null;actor.rotation.set(0,rec.a,0,'YXZ');sound.thud(3);return true
}
// Those that stand after an accident are met by whatever tumbles. of(): the records, share as above.
export const wrecksMet=(of,share)=>meetable((list,x,z,far)=>{
  for(const rec of of())if(rec.car&&rec.phase==='stand'&&able(rec.type)&&Math.hypot(rec.car.actor.position.x-x,rec.car.actor.position.z-z)<far)list.push(solid(rec,share))
})
