// B968: a computer opponent with a gun, shared by Depot 62 and Kahevõitlus: what it sees, how it walks and when it
// fires. Pure. Cover is a list of boxes {x,z,w,d,h}, positions are {x,z}.
export const gunHeight=1.25
// Whether a and b see each other at gun height. The same answer both ways: who can be hit can hit back.
export function sees(a,b,boxes){
  const dx=b.x-a.x,dz=b.z-a.z
  return !boxes.some(q=>{
    if(q.h<=gunHeight)return false
    let from=0,to=1
    for(const [p,d,mid,half] of [[a.x,dx,q.x,q.w/2],[a.z,dz,q.z,q.d/2]]){
      if(Math.abs(d)<1e-9){if(Math.abs(p-mid)>=half)return false;continue}
      const u=(mid-half-p)/d,v=(mid+half-p)/d
      from=Math.max(from,Math.min(u,v));to=Math.min(to,Math.max(u,v))
    }
    return from<to
  })
}
// One step along path (points still ahead, eaten as they are reached); true once it is empty.
export function walk(bot,path,speed,dt){
  let left=speed*dt
  while(path.length&&left>0){
    const q=path[0],dx=q.x-bot.x,dz=q.z-bot.z,d=Math.hypot(dx,dz)
    if(d>1e-6)bot.a=Math.atan2(-dx,-dz)
    if(d>left){bot.x+=dx/d*left;bot.z+=dz/d*left;return false}
    bot.x=q.x;bot.z=q.z;left-=d;path.shift()
  }
  return !path.length
}
// The gun: it is raised for `raise` seconds before a shot, a sign to duck; whoever is out of sight by then is not shot
// at. After a shot it rests. Returns 'raise', 'lower', 'fire' or ''.
export const gun=()=>({phase:'watch',t:0})
export function trigger(g,dt,visible,{raise,rest}){
  if(g.phase==='watch'){
    if(!visible)return ''
    g.phase='raise';g.t=raise;return 'raise'
  }
  g.t-=dt
  if(g.phase==='raise'){
    if(!visible){g.phase='watch';return 'lower'}
    if(g.t>0)return ''
    g.phase='rest';g.t=rest;return 'fire'
  }
  if(g.t<=0)g.phase='watch'
  return ''
}
// Running makes one harder to hit.
export const chance=(skill,moving)=>skill*(moving?.5:1)
