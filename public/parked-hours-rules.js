// B1693: how full a car park is by the city clock. A shopping centre's fills by day and stands nearly empty at night,
// the one of a block of flats empties in the morning and fills in the evening, a workplace's keeps office hours. Every
// car has a fixed place in the queue (rank, 0..1) and stands there while that is under the share its car park has now,
// so the empty bays lie among the taken ones, and all players see the same cars at the same hour. Pure, for
// car-parks.js, landmark.js, parked-hours.js and the tests.

// The most of a car park that is ever taken; car-parks-rules.js parkedIn() lays out that many cars.
export const fullest=.56
// [hour, share of the bays taken], linear between them; free: Saturday and Sunday.
export const shares={
  shop:{work:[[0,.04],[6,.05],[8,.18],[10,.38],[12,.45],[17,.52],[19,.42],[21,.2],[22,.08],[24,.04]],free:[[0,.04],[8,.05],[10,.35],[12,.5],[16,.52],[18,.36],[21,.15],[22,.08],[24,.04]]},
  home:{work:[[0,.56],[6,.56],[8,.4],[10,.3],[16,.32],[18,.45],[21,.54],[24,.56]],free:[[0,.56],[9,.52],[13,.4],[17,.44],[21,.54],[24,.56]]},
  work:{work:[[0,.06],[6,.08],[8,.36],[9.5,.55],[15,.52],[17,.32],[19,.15],[24,.06]],free:[[0,.06],[10,.1],[16,.1],[24,.06]]},
  // B2434: the yard of a one-family house: most are at home at night, some by day.
  yard:{work:[[0,.98],[6.5,.95],[8.5,.5],[10,.4],[15.5,.45],[18,.85],[22,.97],[24,.98]],free:[[0,.95],[10,.85],[13,.65],[18,.8],[22,.95],[24,.95]]},
  // Beside no house whose use is known: a bit of everything.
  town:{work:[[0,.3],[6,.27],[9,.46],[17,.46],[21,.38],[24,.3]],free:[[0,.3],[8,.27],[12,.44],[18,.44],[24,.3]]}
}
export function share(use,hour,free=false){
  const points=shares[use][free?'free':'work']
  for(let i=1;i<points.length;i++)if(hour<=points[i][0]){const [a,u]=points[i-1],[b,v]=points[i];return u+(v-u)*(hour-a)/(b-a)}
  return points[0][1]
}
// The clock in whole hours (113 s of play each): free: a weekend day. As one number, to see when it has turned.
export const hourOf=(minutes,free=false)=>Math.floor(minutes/60)%24+(free?24:0)
export const there=(q,at)=>q.rank<share(q.use,at%24+.5,at>=24)

// What the houses of the address archive (their kind, tile.addresses) are used for.
const uses=new Map(Object.entries({
  shop:'retail supermarket mall department_store',
  home:'apartments residential house detached semidetached_house terrace dormitory',
  work:'office commercial industrial warehouse school kindergarten college university hospital government civic public'
}).flatMap(([use,kinds])=>kinds.split(' ').map(kind=>[kind,use])))
// Whose car park the place at x,z is: the nearest house's whose use is known, within `reach` metres of its address
// point. A big shop's point lies deep inside it, so a shop counts `deep` metres nearer.
export const reach=90,deep=40
export function useAt(addresses,x,z){
  let best=reach,use='town'
  for(const [u,v,,,kind] of addresses||[]){
    const own=uses.get(kind);if(!own)continue
    const d=Math.hypot(u-x,v-z)-(own==='shop'?deep:0)
    if(d<best){best=d;use=own}
  }
  return use
}
// Whether the car at q may come or go unnoticed: well away from the player and the camera and behind the camera's back.
// eye: {x,y,z}, way: the unit vector it looks along, me: the player.
export const clear=30
export const unseen=(q,eye,way,me)=>Math.hypot(q.x-me.x,q.z-me.z)>clear&&Math.hypot(q.x-eye.x,q.z-eye.z)>clear&&
  (q.x-eye.x)*way.x+(q.y-eye.y)*way.y+(q.z-eye.z)*way.z<0
