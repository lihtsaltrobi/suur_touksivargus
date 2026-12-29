// B2187: the yacht and the other vessels of the sea. The ferries sail by the clock alone (ships-rules.js, ferry-rules.js) and cannot
// turn aside, so a yacht is not anchored in their way; one that lies in it all the same (its captain left it there) gives way: it
// moves aside as a ferry comes and back again after it. That too follows from the clock alone, so it is at the same place for everybody.
// Pure, for yacht.js, own-craft.js and the tests.
import {fairways} from './ships-rules.js'
import {lines,ferry} from './ferry-rules.js'
import {besideHull,toShip} from './yacht-rules.js'

const thin=line=>line.filter((_,i)=>i%5===0||i===line.length-1||line.length<9)
// {line, wide (the ferry's beam), ships(t): where its ferries are now}
export const lanes=[...fairways.map(q=>({...q,line:thin(q.line)})),
  ...lines.map(q=>({line:thin(q.way.line),wide:q.beam+2*q.keep,ships:t=>q.ships.map((_,k)=>ferry(q,k,t))}))].map(q=>{
  const xs=q.line.map(r=>r[0]),zs=q.line.map(r=>r[1]);return {...q,box:[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]}})
export const room=36 // metres between the ferry's side and the middle of a yacht that has given way
function nearest(line,x,z){
  let best={d:Infinity,x:0,z:0,nx:1,nz:0}
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],u=c-a,v=d-b,l=u*u+v*v||1,f=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/l)),e=Math.hypot(a+u*f-x,b+v*f-z)
    if(e<best.d){const k=Math.sqrt(l);best={d:e,x:a+u*f,z:b+v*f,nx:-v/k,nz:u/k}}
  }
  return best
}
// The lanes a place is in the way of: for each the nearest point of it, the way out and how far.
const kept=new Map()
export function inLanes(x,z,far=0){
  const key=Math.round(x*2)+','+Math.round(z*2)+','+far;let q=kept.get(key)
  if(!q){
    q=[]
    for(const lane of lanes){
      const r=lane.wide/2+room+far,[a,b,c,d]=lane.box
      if(x<a-r||x>b+r||z<c-r||z>d+r)continue
      const n=nearest(lane.line,x,z);if(n.d>=r)continue
      const u=n.d>1?(x-n.x)/n.d:n.nx,v=n.d>1?(z-n.z)/n.d:n.nz
      q.push({lane,x:n.x,z:n.z,u,v,by:r-n.d})
    }
    if(kept.size>200)kept.clear();kept.set(key,q)
  }
  return q
}
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
// How far a yacht lying at x,z has moved aside at the time t (s of the server's clock): {x,z}, or null.
export function giveWay(x,z,t){
  let sx=0,sz=0,sum=0
  for(const q of inLanes(x,z)){
    let k=0;for(const s of q.lane.ships(t))k=Math.max(k,1-smooth(170,430,Math.hypot(s.x-q.x,s.z-q.z)))
    const m=k*q.by,f=m**4;sx+=q.u*m*f;sz+=q.v*m*f;sum+=f // the one it is most in the way of counts
  }
  return sum>1e-9?{x:sx/sum,z:sz/sum}:null
}
// The nearest ferry under way that comes nearer, within far metres: {name, d, side ('paremalt' …)} or null.
export function ferryNear(b,t,far=420){
  let best=null
  for(const lane of lanes){
    const [a,c,e,f]=lane.box;if(b.x<a-far||b.x>c+far||b.z<e-far||b.z>f+far)continue
    for(const s of lane.ships(t)){
      const d=Math.hypot(s.x-b.x,s.z-b.z);if(d>far||best&&best.d<=d)continue
      const then=lane.ships(t+4).find(q=>q.id===s.id);if(!then||Math.hypot(then.x-s.x,then.z-s.z)<2)continue
      const u=b.x-Math.sin(b.a)*(b.speed||0)*4,v=b.z-Math.cos(b.a)*(b.speed||0)*4
      if(Math.hypot(then.x-u,then.z-v)>d-3)continue
      const l=toShip({x:b.x,y:0,z:b.z,a:b.a},s.x,0,s.z),k=Math.atan2(l.x,-l.z)
      best={name:s.name,d,ship:s,side:Math.abs(k)<.5?'otse eest':Math.abs(k)>2.6?'tagant':k>0?'paremalt':'vasakult'}
    }
  }
  return best
}
// A ferry shoves a yacht under way out of its path, as a tug would: metres to go this step along [x,z], or null.
export function shoved(b,s,dt){
  const c=Math.cos(s.a),n=Math.sin(s.a),dx=b.x-s.x,dz=b.z-s.z,across=dx*c-dz*n,along=dx*n+dz*c
  // The yacht's own width as the ferry sees it: 5 m along it, 26 m across.
  const turn=Math.abs(Math.sin(b.a-s.a)),need=s.beam/2+2+5+21*turn
  if(Math.abs(along)>s.length/2+8+26-21*turn+60||Math.abs(across)>=need)return null
  const go=Math.min(need-Math.abs(across),9*dt)*(across<0?-1:1);return [c*go,-n*go]
}
// ---- Small boats. A step of the yacht from pose a to pose b would run over one of them: that one, or null. boats [{x,z,a,length,beam}].
// One that lies alongside, or that it moves away from, does not hold it.
export function overBoat(a,b,boats){
  for(const o of boats){
    if(Math.hypot(o.x-b.x,o.z-b.z)>40)continue
    const c=Math.cos(o.a),n=Math.sin(o.a)
    for(const u of [-1,0,1])for(const v of [-1,-.5,0,.5,1]){
      const x=o.x+c*u*o.beam/2+n*v*o.length/2,z=o.z-n*u*o.beam/2+c*v*o.length/2,q=toShip(b,x,0,z),now=besideHull(q.x,q.z)
      if(now>.25)continue
      const w=toShip(a,x,0,z);if(now<besideHull(w.x,w.z)-1e-4)return o
    }
  }
  return null
}
