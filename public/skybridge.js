// B1662: one enclosed gallery, supported by the buildings at its ends. The raised
// solid works like a rail bridge, leaving the full road and both pavements open.
import {group,box} from './art.js'
import {solid} from './shapes.js'
import {terrain} from './streets.js'

export function skybridge(t){
  if(!t.skybridge)return
  const {x,z,w,d,a,roof}=t.skybridge,top=terrain(t,x,z)+roof,base=top-3.1
  const g=group(t.g,x,base,z,a)
  t.solids.push({...solid(x,z,w,d,top,a),base})
  const frame=0x535e66,trim=0xc6cacc
  box(g,frame,0,.16,0,w,.32,d)
  box(g,0xb6b5ac,0,1.63,0,w-.12,2.64,d)
  box(g,0x848b90,0,3,0,w+.18,.2,d+.1)
  const bays=Math.round(d/1.6),pitch=d/bays
  for(const side of [-1,1]){
    const u=side*w/2
    box(g,0x344c5c,u,1.74,0,.14,1.54,d)
    for(const y of [.96,2.15,2.53])box(g,trim,u,y,0,.21,.08,d)
    for(let i=0;i<=bays;i++)box(g,trim,u,1.74,i*pitch-d/2,.2,1.55,.09)
    box(g,frame,u,.46,0,.13,.28,d)
  }
}
