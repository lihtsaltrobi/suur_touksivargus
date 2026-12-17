// B910: Toompuiestee 35, the Industry62 building at the origin. Pure numbers and rules in the
// office frame of city.js: u towards Toompuiestee, v along the frontage, y in metres above the plaza.
export const level=10.6,storey=3.2 // Industry62 on the 3rd floor (0 = street level)
export const door={u:7.6,v:0},stair={u:-5.3,v:1.6} // stairwell door on the back wall, same spot upstairs
export const salon={name:'Lokilind',fee:8,u:-5.3,v:-6} // fictional hairdresser on street level
export const upstairs=y=>y>level-1&&y<level+storey
// Highest body and camera inside the footprint, so nobody rises into a slab.
export function ceiling(y){
  if(y<4)return {body:2,eye:3.8}
  if(upstairs(y))return {body:level+1.2,eye:level+storey-.25}
  return null
}
// Height and palette from the tile data: the OSM block under the address point (29 m in the
// 2026 extract) and its address tags. Material is rarely mapped; an office reads as glass.
export function look(address,height){
  const top=Math.round(Math.min(32,Math.max(16,height||16))*10)/10
  const material=address?.[5]||'',kind=address?.[4]||'office'
  const stone=material==='brick'?0xa4563f:material==='concrete'?0xc9c6bf:0xe4e0d6
  const glass=material==='brick'?0x37465a:kind==='office'||material==='glass'?0x2d4f73:0x405066
  const floors=[]
  for(let y=4.4;y+3.1<=top-.4;y+=3.1)floors.push(Math.round(y*10)/10)
  return {top,stone,glass,floors,kind,material}
}
// Floors offered at either stairwell door, the same on every floor: [label, where to stand
// (office frame, y above the plaza), the way to face].
export function stops(){
  return [
    ['Juuksur '+salon.name+' (0. korrus)',{u:-3.7,v:-6,y:0,face:[-1,0]}],
    ['Industry62 (3. korrus)',{u:-3.4,v:stair.v,y:level,face:[1,0]}],
    ['Korter 62 (0. korrus)',{u:-3.9,v:7,y:0,face:[-1,0]}],
    ['Tänavale · Toompuiestee',{u:9,v:0,y:0,face:[1,0]}],
  ]
}
// A new style costs the fee once; the same style again is free.
export function haircut(stats,changed){
  if(!changed)return {ok:true,paid:0}
  if(stats.money<salon.fee)return {ok:false,paid:0}
  stats.money-=salon.fee
  return {ok:true,paid:salon.fee}
}
