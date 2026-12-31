// B2123: where one who is searched for can hide, and from how near the police still find one there. Pure, for hideouts.js.
export const spots={
  tuba:{say:'siseruumis',range:0},
  buss:{say:'reisijate seas',range:7},
  katus:{say:'katuse all',range:14},
  mets:{say:'puude vahel',range:14},
  rahvas:{say:'rahva hulgas',range:12},
  vesi:{say:'vee all',range:0}
}
export const WOOD=5,CROWD=4 // trees within 9 m, people within 7 m
// s: {room, bus, sub, roof, trees, people, speed (m/s), ride}. '' for the open.
export function spotOf(s){
  if(s.room)return 'tuba'
  if(s.sub)return 'vesi'
  if(s.bus)return 'buss'
  if(!(s.speed<3.4))return '' // whoever runs or drives is seen
  if(s.roof)return 'katus'
  if(s.trees>=WOOD)return 'mets'
  return s.people>=CROWD&&!s.ride?'rahvas':''
}
