// B1887: snow kickers on the pistes, as data. Pure: the height the skier rides (city.js height) and the drawn snow
// (slopes.js) both come from rise(). To add one: a line [piste number in slopes-data.js, metres down the piste, size,
// metres aside (right going down is positive)]. tests/ski-tricks.test.mjs checks they lie on the piste, clear of lifts.
import {areas,liftAt} from './ski.js'
import {bumps} from './ski-park.js'

// Metres: length of the ramp, height of the lip, width. The ramp curves up from flat; behind the lip the snow drops
// over `back`, and to the sides over `side`.
export const sizes={S:{long:5,high:.65,wide:5},M:{long:7,high:1.15,wide:6},L:{long:9,high:1.7,wide:7},XL:{long:11,high:2,wide:8}}
export const back=.9,side=.8
export const places={
  'Nõmme':[[0,42,'S',5],[0,88,'M',-5]],
  'Viimsi':[[0,58,'S',-6],[0,122,'M',5],[1,28,'S',5]],
  'Väike Munamägi':[[0,125,'S',5],[0,250,'M',-5],[1,150,'XL',-5],[1,212,'M',5],[3,95,'L',4],[4,132,'M',-4]],
  'Kuutsemägi':[[0,108,'S',-5],[0,175,'M',-6],[1,85,'M',-6],[2,145,'S',6],[4,125,'L',-4],[7,75,'M',4],[1,186,'XL',-5]],
  'Kütioru':[[0,188,'M',-5],[1,142,'S',5],[1,235,'M',-5],[2,200,'M',-5]],
}
export const kickers=areas.flatMap(area=>(places[area.name]||[]).map(([piste,at,size,aside])=>{
  const p=liftAt(area.pistes[piste].line,at),dx=-Math.sin(p.a),dz=-Math.cos(p.a)
  return {area,piste,at,size,aside,...sizes[size],a:p.a,dx,dz,x:p.x-dz*aside,z:p.z+dx*aside}
}))
// The point u metres along a kicker from the foot of its ramp, v metres to the right.
export const point=(k,u,v)=>[k.x+k.dx*u-k.dz*v,k.z+k.dz*u+k.dx*v]
export function rise(k,x,z){
  const X=x-k.x,Z=z-k.z,u=X*k.dx+Z*k.dz
  if(u<=0||u>=k.long+back)return 0
  const v=Math.abs(Z*k.dx-X*k.dz),edge=(k.wide/2+side-v)/side
  if(edge<=0)return 0
  return k.high*(u<k.long?(u/k.long)**2:(k.long+back-u)/back)*Math.min(1,edge)
}
// The kickers, and since B1888 the moguls, waves and boxes (ski-park.js), that reach into the 300 m tile round (x,z), or
// null: most tiles have none and pay nothing.
export function kickersAt(x,z){
  const list=[...kickers,...bumps].filter(k=>{const r=151+(k.far||15);return Math.abs(k.x-x)<r&&Math.abs(k.z-z)<r})
  return list.length?list:null
}
export function raised(list,x,z){let h=0;for(const k of list)h=Math.max(h,k.rise?k.rise(x,z):rise(k,x,z));return h}
