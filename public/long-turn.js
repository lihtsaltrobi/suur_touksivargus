// B2369: a lorry with a trailer needs more of a junction than its own lane (long-turn-rules.js). Before it swings out it waits till nobody is on
// the ground its lorry and trailer will sweep, and the others stay off that ground (spacing.js clearance) till the trailer has passed.
import {tow,follow} from './trucks-rules.js'
import {hulls} from './thing-rules.js'

const WIDE=1.3,LOOK=.25,TURNS=.6,BEFORE=13,PATIENT=20,STUCK=6
const turned=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
// The turns of a way (traffic.js sampler or onWay) at speed m/s: {from, to: its seconds there, ground: what it sweeps, each with the
// second after which the trailer has passed it}.
export function turnsOf(path,type,speed,seat){
  const all=Number.isFinite(path.ends)?path.ends:path.seconds,n=Math.floor(all/LOOK),[,long]=hulls[type].size,T=tow[type],out=[]
  if(!(n>20)||n>6000)return null
  const q=Array.from({length:n},(_,i)=>{const p=path.peek(i*LOOK);return [p.x,p.z,p.heading]})
  for(let i=8;i<n-8;i++){
    // A turn: the heading some 6 m on is another; its middle is where it changes most.
    if(turned(q[i+4][2],q[i-4][2])<TURNS)continue
    let j=i;while(j<n-9&&turned(q[j+5][2],q[j-3][2])>=TURNS)j++
    let from=i,run=0;while(from>0&&run<BEFORE){from--;run+=Math.hypot(q[from+1][0]-q[from][0],q[from+1][1]-q[from][1])}
    let to=j,on=0;while(to<n-1&&on<(T.to+T.hitch)+5){to++;on+=Math.hypot(q[to][0]-q[to-1][0],q[to][1]-q[to-1][1])}
    const ground=[];let s=null
    const add=(x,z,till)=>{for(const g of ground)if(Math.abs(g.x-x)<1.3&&Math.abs(g.z-z)<1.3){g.till=till;return}ground.push({x,z,y:0,stop:0,till,sweep:seat,ground})}
    for(let k=Math.max(0,from-16);k<=to;k++){
      const [x,z,h]=q[k],a=h+Math.PI,t=k*LOOK;s=follow(s,type,x,z,a)
      if(k<from)continue
      for(let m=-long/2+1;m<long/2+1;m+=2)add(x+Math.sin(a)*m,z+Math.cos(a)*m,t)
      for(let m=T.from+1;m<T.to+1;m+=2)add(s.x+Math.sin(s.a)*m,s.z+Math.cos(s.a)*m,t)
    }
    const l=out.at(-1)
    if(l&&from*LOOK<=l.to){l.to=to*LOOK;for(const g of ground)g.ground=l.ground;l.ground.push(...ground)} // a bend right after another is one with it
    else out.push({from:from*LOOK,to:to*LOOK,ground})
    i=j+1
  }
  return out.length?{list:out,at:0,on:null,asked:0,was:0,moved:0,checked:0,passed:false,u:0,seen:0,speed,seat}:null
}
// Whether a body (x, z, a, half its length) is on that ground.
export function onGround(ground,x,z,a,half,wide=.9){
  const s=Math.sin(a),c=Math.cos(a)
  for(const g of ground){const dx=g.x-x,dz=g.z-z,l=dx*s+dz*c,w=dx*c-dz*s;if(Math.abs(l)<half+WIDE&&Math.abs(w)<wide+WIDE)return true}
  return false
}
const held=new Set()
const clash=(a,b)=>{for(const g of a)for(const h of b)if(Math.abs(g.x-h.x)<2.6&&Math.abs(g.z-h.z)<2.6)return true;return false}
function busy(me,turn,obstacles,{x,y,z},yaw){
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw)
  for(const o of held)if(Math.abs(me.seen-o.seen)>1)letGo(o) // its tile has gone, or it has
    else if(o!==me&&clash(o.on.ground,turn.ground))return true
  const g0=turn.ground[0]
  for(const p of obstacles){
    if(!p.ride||p.a===undefined||p.seat===me.seat||Math.abs(p.x-g0.x)>45||Math.abs(p.z-g0.z)>45||Math.abs(p.y-y)>1.65)continue
    const v=Math.abs(p.v||p.speed||0)
    // Its own trailer and who comes behind, and who drives on before it.
    if(turned(p.a,yaw)<.7&&(v>1||(p.x-x)*fx+(p.z-z)*fz<2))continue
    if(onGround(turn.ground,p.x-Math.sin(p.a)*v*.9,p.z-Math.cos(p.a)*v*.9,p.a,(p.half||2.4)+v*.9,v>1?1.8:.6))return true
  }
  return false
}
// Whether the junction has lights that are on: whoever has red there has a stop line among the obstacles.
const LIT=25
function lit({ground:[g]},obstacles){
  for(const p of obstacles)if(p.stop>0&&!p.zebra&&Math.abs(p.x-g.x)<LIT&&Math.abs(p.z-g.z)<LIT)return true
  return false
}
// Called for each such lorry as it drives, u: its second of the way. How many metres it may go on: Infinity when nothing keeps it. red: a light before it.
export function goLong(me,u,time,obstacles,at,yaw,red){
  const l=me.list;me.u=u;me.seen=time
  if(me.on){
    if(u>me.was+.15||u<me.was){me.was=u;me.moved=time}
    // Somebody stands in its way, and may wait for it in turn: then the ground is everybody's again, and it goes on like any other.
    const stuck=time-me.moved>STUCK
    if(!stuck&&u>=me.on.from-3&&u<me.on.to)return Infinity
    letGo(me);if(stuck){me.passed=true;return Infinity}
  }
  let k=me.at;if(!(u<l[k].to)||k&&u<l[k-1].to){k=0;while(k<l.length-1&&u>=l[k].to)k++;me.at=k;me.asked=0;me.passed=false}
  const t=l[k],left=(t.from-u)*me.speed
  if(left>14||u>=t.to)return Infinity
  if(red){me.asked=0;return Infinity}
  if(left<-8||me.passed)return Infinity
  me.asked||=time
  if(time-me.checked>.25){
    me.checked=time
    if(lit(t,obstacles)){me.passed=true;return Infinity} // others wait enough there as it is
    if(!busy(me,t,obstacles,at,yaw)){me.on=t;me.was=u;me.moved=time;held.add(me);return Infinity}
  }
  // It does not wait for ever: then it goes like any other. (Keeping the others away while it waited made the queues of the town longer.)
  if(time-me.asked>PATIENT){me.passed=true;return Infinity}
  return Math.max(0,left)
}
// Whether such a lorry may come into sight here: not in the midst of a turn.
export const clearOfTurn=(me,u)=>{for(const t of me.list)if(u>t.from-1&&u<t.to)return false;return true}
export function letGo(me){me.on=null;me.asked=0;me.passed=false;held.delete(me)}
// The ground nobody else may come onto now, among the obstacles of the traffic.
export function claims(me,y,out){
  const t=me.on;if(!t)return
  for(const g of t.ground)if(g.till>me.u-.4){g.y=y;out.push(g)}
}
