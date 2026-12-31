// B2344: how a yard in the open is laid out (docs/salon.md): what is on show, beside each its board and pots of paint, the seller, the office. u along
// the row, v towards whoever comes; the world's metres are salon-rules.js out(). Pure, for the page, the tests and the check. The quay (B2345) gets one too.
import {heliYard,out} from './salon-rules.js'
import {craftBy} from './autod-rules.js'

export const heli={
  kind:'heli',...heliYard,
  // a: the way the nose points, in the yard's own frame: half towards whoever comes.
  shows:[{type:'saask',u:-13,v:0,a:2.5},{type:'kiil5',u:0,v:0,a:2.5},{type:'kotkas',u:13,v:0,a:2.55}],
  seller:{u:-6.6,v:8.4,a:Math.PI},office:{u:-23.5,v:1,a:.35},gate:{u:0,v:16.5,wide:13},see:260,near:55
}
// The point of a show: x to its right, z to its tail, as in seats.js.
export const at=(q,x,z)=>({u:q.u+x*Math.cos(q.a)+z*Math.sin(q.a),v:q.v-x*Math.sin(q.a)+z*Math.cos(q.a)})
export const world=(Y,q)=>({...out(Y.site,q.u,q.v),a:Y.site.a+(q.a||0)})
export const board=q=>({u:q.u-6.5,v:q.v+2.3})
export const pots=q=>craftBy[q.type].paints.map((color,i)=>({color,u:q.u+3.3+i*1.15,v:q.v+5.2}))
// Before a pot, the board and the pilot's door one stands here.
export const before=(o,d=1)=>({u:o.u,v:o.v+d})
export const byDoor=(q,seat)=>at(q,-2.1,seat[1])
// The camera beside an open window: from where, and which way, so that what is at `to` stands in the free part of the screen (x, y from -1 to 1).
export function aim(eye,to,x,y,fov,aspect){
  const t=Math.tan(fov*Math.PI/360),dx=to.x-eye.x,dz=to.z-eye.z,far=Math.hypot(dx,dz),yaw=Math.atan2(-dx,-dz)+Math.atan(x*t*aspect),pitch=Math.atan2(to.y-eye.y,far)-Math.atan(y*t)
  return [eye.x-Math.sin(yaw)*9,eye.y+Math.tan(pitch)*9,eye.z-Math.cos(yaw)*9]
}
