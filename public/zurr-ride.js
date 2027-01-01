// B1781: the two drives of „Udune foto“: Zurr on a seat of one's vehicle and how many look at him in town (part 4), and the grey
// car of the office that follows one's own track (part 5). All of it is the player's own; others see only them driving.
import {seatPose,poseOf,capacity,layouts} from './seats.js'
import {freeSeat} from './hitch-rules.js'
import {headingOf} from './facing.js'
import {G,p,w,net,floor} from './game.js'
import * as R from './zurr-rules.js'

// The seat for him in what one drives now, 0 for none (another player may sit there, or it has only the one).
export const seatFor=()=>p.ride&&capacity(p.ride)&&(p.wear||0)<3?freeSeat(w.others,net.id,p.ride,!!p.nav):0
// Sits him down: true when he has a seat. His feet are short, so he stands on the seat's cushion of the low cars.
export function seated(o,at){
  const car=G.actors.get('me');if(!car||!at||at>capacity(p.ride))return false
  const v=seatPose(poseOf(car),p.ride,at),L=layouts[p.ride],open=['Moto','Sidecar','Bolt','Quad','Bike','Cargo'].includes(p.ride)
  o.g.position.set(v.x,v.y+(open?.42:.3)+L.y*(open?1:.4),v.z);o.g.rotation.set(car.rotation.x||0,v.a,0,'YXZ');o.g.scale.setScalar(open?.9:.72);return true
}
// ---- The grey car. The player's track is a list of points {x,z,s}, s metres from the first.
export function pursuit(from){
  const c=R.chase(),trail=[{x:from.x,z:from.z,s:0}]
  let i=0
  return {c,trail,x:from.x,z:from.z,a:from.a||0,
    // Where they are now, and what came of it ('', 'caught', 'over').
    step(dt,q,v){
      const last=trail.at(-1),d=Math.hypot(q.x-last.x,q.z-last.z)
      if(d>R.grey.step)trail.push({x:q.x,z:q.z,s:last.s+d})
      const total=trail.at(-1).s+Math.hypot(q.x-trail.at(-1).x,q.z-trail.at(-1).z),r=R.follows(c,dt,total-c.s,v)
      this.left=total-c.s
      while(i<trail.length-2&&trail[i+1].s<=c.s)i++
      const a=trail[i],b=trail[i+1]||q,l=(b.s??total)-a.s||1,k=Math.max(0,Math.min(1,(c.s-a.s)/l))
      this.x=a.x+(b.x-a.x)*k;this.z=a.z+(b.z-a.z)*k
      if(c.v>.4){const want=headingOf(b.x-a.x,b.z-a.z);this.a+=Math.atan2(Math.sin(want-this.a),Math.cos(want-this.a))*Math.min(1,dt*4)}
      if(i>60){trail.splice(0,i-2);i=2} // what lies behind them is forgotten
      return r
    },
    show(g){g.position.set(this.x,floor(this.x,this.z)+.09,this.z);g.rotation.y=this.a}}
}
