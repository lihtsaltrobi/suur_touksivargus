// B1077: where a player may sit down. A bench is {x,z,y,a,w,r,view}: the middle of the seat, the height
// of its top, the yaw of somebody who sits there (ahead is -sin a, -cos a), its length, how near one must
// stand and, for a few, what is seen from there. Pure rules, so node tests can check them.
export const reach=1.38,apart=.64,margin=.31

// The seat of a bench drawn in a group at x,z turned by a: its middle is at u,v in the group and the
// sitter looks along turn (0 = the group's -z, Math.PI = +z, Math.PI/2 = -x).
export const seat=(x,z,a,u,v,y,w,turn,more)=>({x:x+u*Math.cos(a)+v*Math.sin(a),z:z-u*Math.sin(a)+v*Math.cos(a),y,a:a+turn,w,...more})
// The place on the bench nearest to q, away from its ends; side -1 or 1 is the place at that end.
export function place(b,q,side=0){
  const c=Math.cos(b.a),s=Math.sin(b.a),half=Math.max(0,b.w/2-margin)
  const o=side?side*half:Math.max(-half,Math.min(half,(q.x-b.x)*c-(q.z-b.z)*s))
  return {x:b.x+o*c,z:b.z-o*s,y:b.y,a:b.a}
}
// B1806: whether somebody of taken ({x,y,z} on their seats) already sits where at is.
export const occupied=(at,taken)=>taken.some(o=>Math.hypot(o.x-at.x,o.z-at.z)<apart&&Math.abs(o.y-at.y)<1)
// The nearest free place on a bench within reach of q; taken lists the others who sit already.
// B1157: open(at): one can get there from q; a bench behind a wall or a fence is not offered.
export function nearest(list,q,taken=[],open=()=>true){
  let best,far=Infinity
  for(const b of list){
    const by=place(b,q)
    if(Math.hypot(by.x-q.x,by.z-q.z)>=(b.r||reach)||Math.abs(q.y-by.y)>1)continue
    // Somebody in the nearest place leaves the ends of the bench, also the far one (B1806).
    for(const side of [0,-1,1]){
      const at=side?place(b,q,side):by,d=Math.hypot(at.x-q.x,at.z-q.z)
      if(d>=far||occupied(at,taken)||!open(at))continue
      far=d;best={...at,view:b.view}
    }
  }
  return best
}
// Whether the straight way from q to a seat is free: blocked(x,z) says a wall stands there. The last bit before the
// seat does not count: a bench may stand against its wall.
export function way(q,at,blocked){
  const d=Math.hypot(at.x-q.x,at.z-q.z),end=d-.35
  for(let s=.1;s<end;s+=.1)if(blocked(q.x+(at.x-q.x)*s/d,q.z+(at.z-q.z)*s/d))return false
  return true
}
// B1806: the end of bench b for a passer-by who would like to sit at the end `side`: that one, the other when
// somebody sits there, 0 when the bench is full.
export const freeEnd=(b,side,taken)=>[side,-side].find(s=>!occupied(place(b,b,s),taken))||0
// Where the feet land on standing up: a step ahead of the seat, or beside it when that is blocked.
export function ahead(s,blocked,step=.62){
  for(const turn of [0,.8,-.8,1.5,-1.5]){
    const x=s.x-Math.sin(s.a+turn)*step,z=s.z-Math.cos(s.a+turn)*step
    if(!blocked(x,z))return {x,z}
  }
  return null
}
// What the others are told (p.bench): the yaw of the seat as a number above 0, so that the body stays
// against the back while its player looks around.
export function heading(a){const t=a%(2*Math.PI);return t>0?t:t+2*Math.PI}
export const validBench=v=>Number.isFinite(v)&&v>0&&v<=2*Math.PI+1e-6
// Benches of features outside the tiles (the bus station, the sea view…) by feature key.
export const extras=new Map()
export function setBenches(key,list){extras.set(key,list)}
// B1806: the game's own people who sit on benches: functions that give the places taken now, as {x,y,z}.
export const sitters=new Set()
// B2313: the benches a talking company holds; nobody else of the game's own sits down there.
export const kept=new Set()
