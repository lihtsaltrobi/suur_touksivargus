// B898: the mine train in the Estonia mine. The route is a fixed list of straights and bends; the cart
// starts gently, rolls and stops at the far station. Pure geometry for the node tests.
export const ride={seconds:40,lead:2,ease:4,step:2}
// [metres, turn in radians per metre]
const legs=[[26,0],[24,.03],[20,0],[30,-.034],[24,0],[22,.026],[28,0],[24,-.022],[30,0]]
// Points every 2 m: x, z, heading h (the cart moves along +sin h, -cos h, so h=0 runs towards -z).
export const path=(()=>{
  const pts=[{x:0,z:0,h:0,s:0}]
  let x=0,z=0,h=0,s=0
  for(const [len,turn] of legs)for(let d=0;d<len;d+=ride.step){
    h+=turn*ride.step/2;x+=Math.sin(h)*ride.step;z-=Math.cos(h)*ride.step;h+=turn*ride.step/2;s+=ride.step
    pts.push({x:+x.toFixed(3),z:+z.toFixed(3),h:+h.toFixed(5),s})
  }
  return pts
})()
export const length=path.at(-1).s
// Distance along the track t seconds after boarding: a wait, a smooth start, steady speed, a smooth stop.
export function travelled(t){
  const T=ride.seconds,a=ride.ease,u=t-ride.lead,v=length/(T-a)
  if(u<=0)return 0
  if(u>=T)return length
  if(u<a)return v*u*u/(2*a)
  if(u>T-a)return length-v*(T-u)*(T-u)/(2*a)
  return v*(u-a/2)
}
// The point s metres along the track (clamped to the rails).
export function at(s){
  s=Math.max(0,Math.min(length,s))
  const i=Math.min(path.length-2,Math.floor(s/ride.step)),p=path[i],q=path[i+1],f=Math.min(1,(s-p.s)/ride.step)
  return {x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f,h:p.h+(q.h-p.h)*f,s}
}
// Where the cart is t seconds after boarding, and whether the ride is over.
export const cart=t=>({...at(travelled(t)),done:t>=ride.lead+ride.seconds})
// Signs along the way, metres from the start.
export const signs=[[18,'SÜGAVUS 60 M'],[70,'PÕLEVKIVI · KIHT NR 3'],[130,'TERE, KAEVURID!'],[190,'ETTEVAATUST · MADAL LAGI'],[226,'LÕPPJAAM ON LÄHEDAL']]
