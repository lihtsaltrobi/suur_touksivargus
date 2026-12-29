// B1969: the moving parts of a shopping centre's lift (mall-lift.js) in the shaft's own frame: the glass car with its
// panel, the leaves of its doors and of every level's, the call buttons and the floor's number over each door. The
// shaft and the frames of the openings are each level's own (mall-art.js).
import {group,box,batch} from './art.js'
import {leaves,lamps,buttonLook,lit as glow,digits,plate,faces} from './lift-art.js'
import {carOf,half,high,heights,leaf} from './mall-lift-rules.js'

export function liftArt(root,m,panel,buttons){
  const {steel=0xb9c3c8,frame=0x3a4046,floor:ground=0x8a5f42,leaves:tints}=m.look||{} // B2084: a house may have its own metal
  const g=group(root,m.lift.x,0,m.lift.z),hs=heights(m),n=hs.length,car=carOf(m),shown=m.levels.map(l=>String(l.n)),c=group(g),still=group(c)
  g.name='Lift'
  const {u1,v1,h}=car,w=u1*2,d=v1*2
  box(still,0x6d757a,0,-.05,0,w-.1,.14,d-.1);box(still,ground,0,.03,0,w-.3,.02,d-.3)
  box(still,0xd8dde0,0,h+.06,0,w-.1,.12,d-.1);box(still,0xffffff,0,h-.01,0,w-.7,.04,d-.7)
  // Glass all round: posts, a rail on both sides, and the steel behind the panel.
  for(const a of [-1,1])for(const b of [-1,1])box(still,frame,a*(u1-.09),h/2,b*(v1-.09),.07,h,.07)
  for(const b of [-1,1])box(still,steel,0,1,b*(v1-.14),w-.35,.05,.05)
  box(still,frame,panel.u-.05,h/2,0,.05,h,1.06)
  for(const b of [-1,1])box(still,steel,u1-.09,h/2,b*(half+(v1-half)/2),.05,h,v1-half-.08)
  box(still,steel,u1-.09,(high+h)/2,0,.05,h-high,d-.2)
  plate(still,panel,buttons,m.notice||'Kuni 6 inimest ja 12 kotti',.6,.2);batch(still);faces(c,panel,buttons)
  const inCar=digits(c,shown,panel.u+.03,panel.y+panel.h/2+.02,0),outer=group(g),over=digits(outer,shown,u1+.12,2.5,.78)
  const leafs=leaves(g,2*n+2,tints),lamp=lamps(g,buttons.length+n)
  g.traverse(o=>{if(o.isMesh)o.castShadow=false})
  let number=null
  return {g,
    // q: lift-rules pose; y: the car's floor; at: the level it is at or passes; lit(n), looked; floor: the player's.
    set(q,y,{lit,looked,at,floor}){
      c.position.y=y;outer.position.y=hs[floor]
      for(let i=0;i<n;i++)for(const k of [0,1]){const o=leaf(m,k?1:-1,q.at===i?q.open:0);leafs.set(2*i+k,u1-.01,hs[i]+.02,o.v,high-.03,o.w)}
      for(const k of [0,1]){const o=leaf(m,k?1:-1,q.open);leafs.set(2*n+k,u1-.16,y+.04,o.v,high-.05,o.w)}
      leafs.done()
      buttons.forEach((b,i)=>lamp.set(i,panel.u+.03,y+panel.y+b.y,panel.v-b.v,...buttonLook(b,looked,b.to!==undefined&&lit(b.to))))
      for(let i=0;i<n;i++)lamp.set(buttons.length+i,u1+.11,hs[i]+1.2,.98,.11,lit(i)?glow.on:glow.off)
      lamp.done()
      if(at!==number){number=at;inCar(shown[at]);over(shown[at])}
    }
  }
}
