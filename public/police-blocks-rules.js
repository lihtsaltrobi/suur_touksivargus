// B2123: where the police close the streets round the one they look for: at the ring's edge (police-sight-rules.js area), first where the
// player was heading, or ahead of one in sight on the move. Spikes lie before the cars from the fourth star. Pure, for police-blocks.js.
export const APART=70,LEASTWIDE=5,AHEAD=[90,210] // metres; how far ahead of one in sight
export const BEFORE=13 // the spikes lie so far before the cars
// Where the edges {a,b,width} cross the circle {x,z,r}: [{x,z,a (across the road, a car stands so), out (the way from the middle, a unit), width}].
export function crossings(edges,c){
  const out=[]
  for(const e of edges){
    if(!(e.width>=LEASTWIDE)||e.way?.bridge||e.way?.tunnel||e.way?.passage)continue
    const [x0,z0]=e.a,[x1,z1]=e.b,d0=Math.hypot(x0-c.x,z0-c.z)-c.r,d1=Math.hypot(x1-c.x,z1-c.z)-c.r
    if(d0<0===d1<0)continue
    let lo=0,hi=1;for(let i=0;i<18;i++){const m=(lo+hi)/2,d=Math.hypot(x0+(x1-x0)*m-c.x,z0+(z1-z0)*m-c.z)-c.r;if(d<0===d0<0)lo=m;else hi=m}
    const f=(lo+hi)/2,len=Math.hypot(x1-x0,z1-z0)||1,s=d1>d0?1:-1,ux=(x1-x0)/len*s,uz=(z1-z0)/len*s
    out.push({x:x0+(x1-x0)*f,z:z0+(z1-z0)*f,ux,uz,a:Math.atan2(-uz,ux),width:e.width})
  }
  return out
}
// The best n of them: by the way the player goes (vx,vz), the wider road first where that says nothing, none near one that stands (taken).
export function choose(list,c,v,n,taken=[]){
  const speed=Math.hypot(v.x||0,v.z||0),out=[]
  const score=q=>{const dx=q.x-c.x,dz=q.z-c.z,d=Math.hypot(dx,dz)||1;return (speed>1?(dx*v.x+dz*v.z)/d/speed*3:0)+q.width/12}
  for(const q of list.map(q=>({q,s:score(q)})).sort((a,b)=>b.s-a.s)){
    if(out.length>=n)break
    if([...taken,...out].every(t=>Math.hypot(t.x-q.q.x,t.z-q.q.z)>=APART))out.push(q.q)
  }
  return out
}
// The circle the streets are closed on: round the ring, or for one in sight on the move the far side of a circle ahead.
export const circle=(ring,me,speed)=>ring?{x:ring.x,z:ring.z,r:Math.max(60,ring.r)}:speed>6?{x:me.x,z:me.z,r:Math.min(AHEAD[1],AHEAD[0]+speed*5)}:null
// How the cars stand: one across a narrow street, two nose to tail across a wide one with a gap for a car by the kerb. Offsets across the road.
export const stand=width=>width>=9?[-width/4-.3,width/4+.3]:[width>6.5?-.9:0]
// The spikes: a strip across all of the road but the last metre, on the side one comes from.
export const strip=q=>({x:q.x-q.ux*BEFORE,z:q.z-q.uz*BEFORE,ux:q.ux,uz:q.uz,half:Math.max(2,q.width/2-1)})
// Whether a vehicle going from a to b crosses the strip.
export function over(s,a,b){
  const at=q=>(q.x-s.x)*s.ux+(q.z-s.z)*s.uz,u=at(a),v=at(b)
  if(u>0===v>0||Math.abs(v-u)>25)return false
  const f=u/(u-v),x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f
  return Math.abs((x-s.x)*-s.uz+(z-s.z)*s.ux)<=s.half
}
// Whether one that stands is of no use any more: far from the player, or the ring has long gone past it.
export const useless=(q,me,ring)=>Math.hypot(q.x-me.x,q.z-me.z)>420||!!ring&&Math.hypot(q.x-ring.x,q.z-ring.z)<ring.r*.45&&Math.hypot(q.x-me.x,q.z-me.z)>60
