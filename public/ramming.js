// B1996: a player's car and another player's (the rules are in shoved-rules.js). physics.js drive() finds the contact, as with
// any vehicle; ram() is asked from rides.js shove(). The one who drove into it has the whole blow at once on his own screen and
// tells the server, which works out the other's share and tells him: struckBy() below.
import {body,own,spinCap} from './collide-rules.js'
import {open,ram as rule,foreseen} from './shoved-rules.js'
import {tracks} from './interp.js'
import {lastHit} from './physics.js'
import {G,p,w,net,testApi} from './game.js'

const felt=new Map() // the other player → when (G.elapsed) the two last met, here
const ahead=new Map() // the other player → {t, dx,dz, dv}: the change of its speed its snapshots do not show yet
let braked=false // it stood with nothing pressed when it was hit
const counts={told:0,felt:0,twice:0,refused:0}
// p's vehicle met the car of the player v (around()'s row of it): whether it gives way.
export function ram(v,hit,B,c){
  if(w.game||!open(p,v)||w.others.every(q=>q.id!==v.id))return false
  if(G.elapsed-(felt.get(v.id)??-9)<rule.gap/1000+.05||hit.closing<rule.least)return false
  felt.set(v.id,G.elapsed);counts.told++
  net.send({pos:p,contact:{id:v.id,ram:{x:B.x,z:B.z,a:B.a,cx:c.x,cz:c.z,nx:c.nx,nz:c.nz}}})
  expect(v.id,hit.b.vx-B.vx,hit.b.vz-B.vz)
  return true
}
function expect(id,dx,dz){const dv=Math.hypot(dx,dz);if(dv>.3)ahead.set(id,{t:G.elapsed,dx,dz,dv:Math.min(dv,rule.most)})}
// Another player's place {x,z,...} as it will be once their snapshots show the blow; at itself when there is none. newest: at
// is their newest snapshot, else where they are drawn, behind that (interp.js).
export function foresee(id,at,newest=false){
  const o=ahead.get(id)
  if(!o||!at)return at
  const age=G.elapsed-o.t,far=foreseen(age,o.dv,newest?.13:.05+(tracks.get(id)?.behind||150)/1000)
  if(!far&&age>.5){ahead.delete(id);return at}
  const k=far/(Math.hypot(o.dx,o.dz)||1)
  return {...at,x:at.x+o.dx*k,z:at.z+o.dz*k}
}
// The server's word: another player (by) drove into this one's car, or (no: why) it did not let this one's blow through.
// Answers the blow to dent the car with, 0 for none. Felt once: both pages may have found the same contact.
export function struckBy({by,no,dx,dz,dw,blow,cx,cz,nx,nz,back,at}){
  if(no){counts.refused++;counts.why=no;ahead.delete(by);return 0}
  if(w.game||!open(p,{ride:p.ride})||p.away||![dx,dz,dw,blow,cx,cz,nx,nz].every(Number.isFinite)||net.now()-at>1500)return 0
  if(G.elapsed-(felt.get(by)??-9)<rule.gap/1000+.1){counts.twice++;return 0}
  felt.set(by,G.elapsed);counts.felt++
  braked=Math.hypot(p.speed||0,p.side||0)<.5
  const b=body(p.ride,{x:p.x,z:p.z,a:p.a,speed:p.speed||0,side:p.side||0,yaw:p.yaw||0}),k=Math.min(1,(rule.most+Math.abs(p.speed||0)+3)/Math.max(.01,Math.hypot(dx,dz)))
  const now=own(b,b.vx+dx*k,b.vz+dz*k)
  p.speed=now.speed;p.side=now.side;p.yaw=Math.max(-spinCap,Math.min(spinCap,(p.yaw||0)+dw*k));delete p.move
  if(Array.isArray(back)&&back.every(Number.isFinite))expect(by,back[0],back[1])
  // As a hit of its own: the sparks, the dent's side, the co-driver. The normal looks towards this car.
  const l=Math.hypot(dx,dz)||1
  Object.assign(lastHit,{n:lastHit.n+1,x:cx,z:cz,nx:-nx,nz:-nz,ux:-dx/l,uz:-dz/l,normal:blow,along:0,other:{ride:'player'},hit:null,met:null,mine:0,theirs:blow})
  return Math.min(blow,40)
}
// A car that stood with nobody pressing anything has its handbrake on: hit, it slides to a stop like a parked one instead of
// rolling off down the street with an idle driver. Any pedal or the wheel lets it go. Answers the brake for this frame.
export function braced(forward,steer,brake){
  if(!braked)return brake
  if(forward||steer||brake||Math.hypot(p.speed||0,p.side||0)<.1){braked=false;return brake}
  return 1
}
testApi({ramming:{counts,felt,ahead}})
