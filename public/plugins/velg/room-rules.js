// B2232: the room of the car workshop: sizes, places and who stands where, pure, for the room (room.js, life.js) and the tests. x to the right,
// z towards the lane, metres from the middle; a person looks along -sin a, -cos a. A car on a lift has its bonnet towards the room (+z).
import {faults,places} from '../../repair-lines.js'
const R=Math.PI/2
export const hall={X:10,Z:7,H:5.4,door:{x:0,half:.85,top:2.4},gate:{x:5.6,w:5,h:3.6},spawn:{x:0,z:5.4,a:0},
  desk:{x:-5.4,z:4.1,w:4.4,d:.8,h:1.02},bench:{x:-9.5,z:.6,w:4.2,d:.75},shelf:{x:9.55,z:1.2,w:3},big:{x:9.55,z:4.6,w:2.6},list:{x:2.05,z:6.35},corner:{x:-8.4,z:6.2},guest:{x:1.4,z:2.6,a:0}}
export const LIFT=1.72,lifts=[-6.9,-2.3,2.3,6.9].map(x=>({x,z:-3.3}))
export const reach=3.1
// The customers before the desk, by where they are in the row; the staff that have nothing to do, behind it and by the bench.
export const queueAt=i=>({x:-3.9-i*1.05,z:2.75,a:Math.PI})
export const staffAt=i=>[{x:-5.2,z:5.1,a:0},{x:-8.75,z:.4,a:R},{x:-7,z:5.1,a:0}][i%3]
// Where somebody stands who works on a car: before its bonnet, or under it.
export const workAt=(bay,up)=>({x:lifts[bay].x+(up?.35:-.35),z:up?-2.5:-.55,a:0})
// Where a place of a car is, for the names over it: on the floor or up.
const at={kapott:[0,1.05,2.1],salong:[1.05,1.05,.2],pagas:[-1.05,1.1,-1.3],ratas:[.95,.25,1.35],pohi:[0,.2,.1],toru:[-.8,.2,-1]}
export const placeAt=(bay,k,up)=>({x:lifts[bay].x+at[k][0],y:at[k][1]+(up?LIFT:0),z:lifts[bay].z+at[k][2]})
// Whether a car is up, for everybody alike: as it was last looked at, and where the work on it is.
export function isUp(c){
  if(c.step==='work'||c.step==='part')return !!places[faults[c.guess]?.at]?.up
  if(c.step!=='bay')return false
  const l=Object.keys(c.looked||{}).at(-1);return !!places[l]?.up
}
// The car one stands at: the nearest lift within reach, or -1.
export function bayBy(x,z,bays){let b=-1,d=reach*reach;for(let i=0;i<bays;i++){const u=x-lifts[i].x,v=Math.max(0,Math.abs(z-lifts[i].z)-1.6),m=u*u+v*v;if(m<d){d=m;b=i}}return b}
