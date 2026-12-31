// B2111: the measures of the city's sorting plant (waste-plant-art.js), pure: the hall, the belt, where the machines may stand and what stops a walker.
export const hall={w:34,d:16,h:7,gate:5.4},belt={v:-2.4,h:1.05,from:-13.2,to:13.2},slots=[-8.4,-2.8,2.8,8.4],desk={u:-11.4,v:2.6}
export const plantSolids=[[0,-hall.d/2,hall.w+.3,.34,hall.h],...[-1,1].flatMap(e=>[[e*hall.w/2,0,.34,hall.d,hall.h],[e*(hall.w/2+hall.gate)/2,hall.d/2,hall.w/2-hall.gate,.34,hall.h]]),
  [0,belt.v,belt.to-belt.from,2.9,3],[-14.7,belt.v,2.9,3.1,3],[14.6,-3,3.1,4.6,1.5],[desk.u,desk.v,1.4,.8,1.2],[12.8,4.8,1.9,2.2,.8],[hall.w/2+3.6,-3,6.6,7.2,4.4],[-12.2,10.8,4.2,2.5,1.7]]
