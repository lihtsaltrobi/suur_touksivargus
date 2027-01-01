// B2024: the points of the way on the map, in the order they are passed: the first one is the destination everything else
// reads (trip.js goal). Pure rules, tested in tests/waypoints.test.mjs. A point is {kind,name,x,z,reach}; every function
// gives a new list and leaves the old one alone, so a point keeps its identity until it is moved.
export const most=8
export const reachOf=kind=>kind==='town'?120:kind==='place'?45:22
// B2423: every point has a name: one without stopped the map's step for good (trip.js status reads its length).
export const point=spot=>({...spot,name:String(spot.name||spot.label||'Koht kaardil'),reach:spot.reach??reachOf(spot.kind)})
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Why a spot cannot be added at the end, or ''. The same place twice in a row is a finger that slipped.
export function refuse(list,spot){
  if(list.length>=most)return 'Teele mahub kuni '+most+' punkti'
  const last=list.at(-1)
  return last&&gap(last,spot)<5?'See punkt on juba teel':''
}
export const add=(list,spot)=>refuse(list,spot)?list:[...list,point(spot)]
export const remove=(list,i)=>list.filter((_,k)=>k!==i)
export const replace=(list,i,spot)=>list.map((q,k)=>k===i?point(spot):q)
// The point at i to the place `to`, the others close up.
export function move(list,i,to){
  if(!list[i]||to<0||to>=list.length||i===to)return list
  const out=[...list];out.splice(to,0,...out.splice(i,1));return out
}

// Whether the first point is behind. The last one ends the way as it always did: there, and slowly enough. One on the way
// is only gone through, so any speed will do; and where no road leads all the way, the end of the road counts when the
// point is within a short walk of it. now: where along the way to it one is (trip-rules.js follow), or null.
export const walkIn=60
export function passed({goal,at,speed=0,last=true,now=null,tail=Infinity}){
  if(gap(at,goal)<goal.reach)return !last||speed<12
  return !last&&!!now&&now.left<15&&now.off<20&&tail<walkIn
}
// The way over all the points: legs[i] is the way to point i, {metres} along the roads or null while there is none.
// {metres, sure}: sure is false when a leg is only a straight line.
export function whole(at,points,legs){
  let metres=0,sure=true,from=at
  points.forEach((q,i)=>{const m=legs[i]?.metres;if(m==null)sure=false;metres+=m??gap(from,q);from=q})
  return {metres,sure}
}

// ---- What a reload of the tab keeps (sessionStorage, as resume.js keeps the player).
export const store='teepunktid'
const text=v=>typeof v==='string'&&v.trim()?v.trim().slice(0,80):''
const real=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=5e5
export const encode=list=>JSON.stringify({v:1,points:list.map(({kind,name,x,z,reach})=>({kind,name,x,z,reach}))})
// Whatever was kept, clean: points that make no sense are left out, the rest keep their order. kinds: the known ones.
export function decode(raw,kinds){
  let o;try{o=JSON.parse(raw)}catch{return []}
  if(o?.v!==1||!Array.isArray(o.points))return []
  return o.points.filter(q=>q&&typeof q==='object'&&real(q.x)&&real(q.z)&&text(q.name)).slice(0,most).map(q=>{
    const kind=typeof q.kind==='string'&&Object.hasOwn(kinds,q.kind)?q.kind:'place'
    return {kind,name:text(q.name),x:q.x,z:q.z,reach:Number.isFinite(q.reach)&&q.reach>=5&&q.reach<=200?q.reach:reachOf(kind)}
  })
}
