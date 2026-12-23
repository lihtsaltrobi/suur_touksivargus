// B1717: what a hard crash leaves on the road: chips of the car's paint, dark plastic of the bumpers and bits of lamps
// and glass fly off the place it hit, fall and lie there a few seconds. Pure; glass-shards.js draws them together with
// the panes' own shards, puffs.js the dust.
import {metal} from './sparks-rules.js'
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
export const glass=0xcfe6ee,plastic=0x23262b,red=0xc3261c,amber=0xf08a1d
// From this speed into the solid (m/s), and at most so many bits; a bicycle or a board sheds hardly any.
export const from=5,most=26
export const count=(normal,type)=>normal<from?0:Math.round(clamp((normal-from+2)*1.7,3,most)*metal(type))
// The dust knocked out of the car, the wall and the road: [puffs, size].
export const dust=(normal,rain=0)=>normal<from||rain>.3?null:[Math.round(clamp(normal/3,2,7)),clamp(.35+normal*.03,.5,1.1)]
// Bit i's colour and size in shares of a pane's shard: half dark plastic and paint, the rest lamps and glass.
export function piece(i,paint){
  const k=i%6
  return k<2?{color:plastic,size:3.2}:k===2||k===4?{color:paint,size:2.9}:k===3?{color:glass,size:1.6}:{color:i%12===5?red:amber,size:1.9}
}
// Where bit i starts and how it flies: off the solid (nx, nz) and on along the way the vehicle went (ux, uz), a harder
// hit throws further. Most go out to the sides, past the car, where the one behind the wheel sees them. h is physics.js lastHit with the height y.
export function fling(h,rand){
  const off=.6+rand()*(1.2+h.normal*.13),on=(rand()-.25)*Math.min(5,(h.along||0)*.35),side=rand()<.5?-1:1,across=side*(.8+rand()*(2.4+h.normal*.12)),w=side*(.25+rand()*.6)
  return {x:h.x+h.nx*.25-h.nz*w,y:h.y+.1+rand()*.35,z:h.z+h.nz*.25+h.nx*w,
    vx:h.nx*off+h.ux*on-h.nz*across,vz:h.nz*off+h.uz*on+h.nx*across,vy:1.4+rand()*(2+h.normal*.07)}
}
// Seconds a bit lies there before it has shrunk away (glass panes' shards keep their own, shorter).
export const life=5.5
