// B1156 (M087): which of several things close by the E or F prompt points at. Priority first (lower wins, as the
// prompt order), then a mix of distance and facing: the thing in front of the player wins over one behind at the same
// distance. A thing with a wall between it and the player never wins. The one chosen last keeps winning until another
// is clearly better (hold), so two equal things close by do not make the prompt flicker. nearest.js runs it.

export const range=4 // metres: further things are not looked at
export const every=.1 // seconds between two choices (about 10 a second)
export const turnCost=.5 // metres of distance one radian off the facing is worth
export const hold={m:.3,rad:15*Math.PI/180} // the lead another needs over the current one
export const margin=hold.m+turnCost*hold.rad
const ends={near:.25,far:.4} // the ray skips the last bits at both ends: the player's own body, the thing's footing

// The signed turn from heading a (as p.a: forward is -sin a, -cos a) to a point dx, dz away, radians.
export function off(a,dx,dz){
  const fx=-Math.sin(a),fz=-Math.cos(a),rx=Math.cos(a),rz=-Math.sin(a)
  return Math.atan2(dx*rx+dz*rz,dx*fx+dz*fz)
}
// Lower is better: distance plus the turn it takes to face it.
export function score(c,me){
  const dx=c.x-me.x,dz=c.z-me.z
  return Math.hypot(dx,dz)+turnCost*Math.abs(off(me.a,dx,dz))
}
// Whether nothing solid stands between the player and the thing. hit(x, z): solid there. Steps of `step` metres; the
// ends (the player's own spot, the thing against its wall) are left out.
export function visible(me,c,hit,step=.2){
  if(!hit)return true
  const dx=c.x-me.x,dz=c.z-me.z,d=Math.hypot(dx,dz)
  if(d<=ends.near+ends.far)return true
  const n=Math.ceil(d/step)
  for(let i=1;i<n;i++){
    const t=i/n,s=t*d
    if(s<ends.near||s>d-ends.far)continue
    if(hit(me.x+dx*t,me.z+dz*t))return false
  }
  return true
}
const keyOf=c=>c.key??c
// The chosen one among list ({x, z, prio?, key?}) for the player me ({x, z, a}); prev is the last choice (its key).
// opts: hit (see visible), reach (default range). Answers the candidate or null.
export function choose(list,me,prev=null,{hit=null,reach=range}={}){
  let best=null,bs=Infinity,bp=Infinity,cur=null,cs=Infinity
  const scored=[]
  for(const c of list){
    const d=Math.hypot(c.x-me.x,c.z-me.z)
    if(!(d<=reach))continue
    scored.push({c,p:c.prio??0,s:score(c,me)})
  }
  // The best first, so the sight lines walked are few: the first one seen at the top priority wins.
  scored.sort((a,b)=>a.p-b.p||a.s-b.s)
  for(const e of scored){
    if(e.p>bp)break
    if(!visible(me,e.c,hit))continue
    if(!best){best=e.c;bs=e.s;bp=e.p}
    if(prev!=null&&keyOf(e.c)===prev&&e.p===bp){cur=e.c;cs=e.s}
    if(cur||prev==null)break
  }
  if(cur&&cur!==best&&cs-bs<margin)return cur
  return best
}
