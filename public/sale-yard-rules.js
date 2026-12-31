// B2344: how a yard in the open is laid out (docs/salon.md): what is on show, beside each its board and pots of paint, the seller, the office. u along
// the row, v towards whoever comes; the world's metres are salon-rules.js out(). Pure, for the page, the tests and the check.
import {heliYard,boatQuay,out} from './salon-rules.js'
import {craftBy} from './autod-rules.js'

export const heli={
  kind:'heli',...heliYard,
  // a: the way the nose points, in the yard's own frame: half towards whoever comes.
  shows:[{type:'saask',u:-13,v:0,a:2.5},{type:'kiil5',u:0,v:0,a:2.5},{type:'kotkas',u:13,v:0,a:2.55}],
  seller:{u:-6.6,v:8.4,a:Math.PI},office:{u:-23.5,v:1,a:.35},gate:{u:0,v:16.5,wide:13},see:260,near:55
}
// B2345: the quay. The boats lie with their noses to the broad pontoon, each beside a finger one steps aboard from; the yacht with its stern to it, so
// that one walks straight in. board, pots, door: where these stand when not as in the yard (below); long fingers have the berths of what is sold.
const boat=(type,u,long)=>({type,u,v:3.3-long/2,a:Math.PI,board:{u:u-4.7,v:4.95},pots:{u:u-2.7,v:4.8,step:1.1},door:-2.2})
export const quay={
  kind:'boat',kinds:['boat','yacht'],...boatQuay,
  shows:[boat('rib',-14.7,4.6),boat('kala',-4.2,7),boat('purje',6.3,8),boat('kaater',16.8,7.4),{type:'merineitsi',u:-33,v:-22.3,a:0,board:{u:-26.6,v:4.95},pots:{u:-24.4,v:4.8,step:1.1},door:null}],
  seller:{u:3,v:7.9,a:Math.PI},office:{u:12.5,v:13.6,a:Math.PI},ask:{u:12.5,v:9.9},gate:{u:0,v:12.6,wide:4.6},back:7.4,see:300,near:64
}
// Its decks, in the quay's frame: middle, width along u, depth along v; the bridge from the shore climbs with the ground under it.
export const deckTop=1 // metres over the bed of the sea there, on which it stands
export const bed=-14.8 // datum: known also when one comes back from afar and the ground there is not here yet
export const decks=[{u:-14,v:7.5,w:76,d:7},...quay.shows.filter(q=>q.door).map(q=>({u:q.u+2.25,v:-.5,w:1.5,d:9})),{u:22.75,v:-15.5,w:1.5,d:39},{u:12.5,v:13.5,w:9,d:5}]
export const bridge={u:0,w:4,from:11,to:35.6}
// How high the bridge is at v, over the ground ground(v): level with the pontoon, then up the shore, and flat on it at the end.
// Over water it is never lower than .65 over the ground: whoever stands lower there swims (movement.js).
export const bridgeTop=(v,base,ground)=>Math.max(base+deckTop,ground+.08+.72*Math.min(1,Math.max(0,bridge.to-v)/2.4))
// As movement.js reads floors (boat-rules.js quayFloors). ground(x,z): its height there.
export function saleDecks(ground){
  const s=quay.site,base=bed,box=(q,h,roofAt)=>({...out(s,q.u,q.v),w:q.w,d:q.d,h,a:s.a,c:Math.cos(s.a),s:Math.sin(s.a),roofAt})
  const g=bridge,at=(x,z)=>bridgeTop(z-s.z,base,ground(x,z)) // the site looks south: v is z
  return [...decks.map(q=>box(q,base+deckTop,()=>base+deckTop)),box({u:g.u,v:(g.from+g.to)/2,w:g.w,d:g.to-g.from},ground(s.x+g.u,s.z+g.to)+.7,at)]
}
export const onDecks=(x,z,r=0)=>{const s=quay.site,u=x-s.x,v=z-s.z;return [...decks,{u:bridge.u,v:(bridge.from+bridge.to)/2,w:bridge.w,d:bridge.to-bridge.from}].some(q=>Math.abs(u-q.u)<q.w/2+r&&Math.abs(v-q.v)<q.d/2+r)}
// The point of a show: x to its right, z to its tail, as in seats.js.
export const at=(q,x,z)=>({u:q.u+x*Math.cos(q.a)+z*Math.sin(q.a),v:q.v-x*Math.sin(q.a)+z*Math.cos(q.a)})
export const world=(Y,q)=>({...out(Y.site,q.u,q.v),a:Y.site.a+(q.a||0)})
export const board=q=>q.board||({u:q.u-6.5,v:q.v+2.3})
export const pots=q=>craftBy[q.type].paints.map((color,i)=>q.pots?{color,u:q.pots.u+i*q.pots.step,v:q.pots.v}:{color,u:q.u+3.3+i*1.15,v:q.v+5.2})
// Before a pot, the board and the pilot's door one stands here.
export const before=(o,d=1)=>({u:o.u,v:o.v+d})
export const byDoor=(q,seat)=>at(q,q.door??-2.1,seat[1])
// The camera beside an open window: from where, and which way, so that what is at `to` stands in the free part of the screen (x, y from -1 to 1).
export function aim(eye,to,x,y,fov,aspect){
  const t=Math.tan(fov*Math.PI/360),dx=to.x-eye.x,dz=to.z-eye.z,far=Math.hypot(dx,dz),yaw=Math.atan2(-dx,-dz)+Math.atan(x*t*aspect),pitch=Math.atan2(to.y-eye.y,far)-Math.atan(y*t)
  return [eye.x-Math.sin(yaw)*9,eye.y+Math.tan(pitch)*9,eye.z-Math.cos(yaw)*9]
}
