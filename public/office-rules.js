// B910: Toompuiestee 35, the Industry62 building at the origin. Pure numbers and rules in the
// office frame of city.js: u towards Toompuiestee, v along the frontage, y in metres above the plaza.
// Storeys are 3.8 m apart from 4.4 m up; the house hangs over the street level at `under` (B947).
export const level=12,storey=3.2,pitch=3.8,under=4.1 // Industry62 on the 3rd floor (0 = street level)
export const door={u:7.6,v:0},stair={u:-5.3,v:1.6} // stairwell door on the back wall, same spot upstairs
export const salon={name:'Lokilind',fee:8,u:-5.3,v:-6} // fictional hairdresser on street level
// B1758: the street in front of the door, where the story's office scenes stand and the office talk is measured from.
export const front={u:16.71,v:3.2}
// B1758: the car park of the house, under the columns of its round south-west end: five places side by side, their backs
// to the granite wall (office-shell.js parking()), noses out (a, in the office frame), and the asphalt from there out
// between the columns to the mapped service road behind the house, which leads to Toompuiestee.
export const bay={u:-5.2,v:20,pitch:2.6,n:5}
export const stall=k=>({u:bay.u,v:+(bay.v+k*bay.pitch).toFixed(2),a:-Math.PI/2})
export const carPark=[[-14,18.3],[7,18.3],[8.2,21.6],[8.7,25.4],[7.2,29.6],[5.8,31.8],[6.4,38.8],[-6.5,40.1],[-7,34],[-12,30.8],[-14.6,26.3],[-15,21]]
export const stripes=Array.from({length:bay.n+1},(_,k)=>[bay.u,+(bay.v+(k-.5)*bay.pitch).toFixed(2)])
// What the house and its paved front cover, where no mapped car is parked. The mapped car park across the service road
// behind the house begins some 17 m back.
export const grounds=(u,v)=>Math.hypot(u,v)<40&&u>-17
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
  const top=Math.round(Math.min(32,Math.max(20,height||20))*10)/10
  const material=address?.[5]||'',kind=address?.[4]||'office'
  const stone=material==='brick'?0xa4563f:material==='concrete'?0xc9c6bf:0xe4e0d6
  const glass=material==='brick'?0x37465a:kind==='office'||material==='glass'?0x2d4f73:0x405066
  const floors=[]
  for(let y=4.4;y+pitch<=top-.4;y+=pitch)floors.push(Math.round(y*10)/10)
  return {top,stone,glass,floors,kind,material}
}
// The outline of the glass body, after the OSM footprint (a long S with a round head to the south-west)
// but with the front straight along the plaza, where the entrance and the shop windows are.
const corners=[[7.2,-18.4],[7.2,18.4],[8.4,21.6],[9.1,25.4],[7.6,29.8],[3.6,33.6],[-1.8,35.2],[-7.6,34.2],[-12.4,31],[-15,26.3],[-15.4,21],[-14,12],[-11.5,2],[-9.6,-8],[-8.6,-18],[-8.4,-30],[-9,-42],[-9.9,-51.2],[-8.9,-52.8],[-5.5,-49.5],[-1.5,-43],[2.5,-35.5],[5.6,-27.5],[6.9,-21.5]]
// One point per glass bay (about 1.35 m), eased through the corners; the straight front stays straight.
export function outline(bay=1.35){
  const out=[],n=corners.length
  for(let i=0;i<n;i++){
    const [p,a,b,q]=[-1,0,1,2].map(k=>corners[(i+k+n)%n]),len=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.max(1,Math.round(len/bay))
    // Each corner is passed along the line between its neighbours, at the pace of this stretch.
    const pace=(m,e)=>{const r=Math.hypot(e[0]-m[0],e[1]-m[1]);return [(e[0]-m[0])/r*len,(e[1]-m[1])/r*len]},m=pace(p,b),e=pace(a,q)
    for(let k=0;k<steps;k++){
      const t=k/steps,t2=t*t,t3=t2*t
      out.push(i===0?[a[0],a[1]+(b[1]-a[1])*t]:[0,1].map(j=>(2*t3-3*t2+1)*a[j]+(t3-2*t2+t)*m[j]+(3*t2-2*t3)*b[j]+(t3-t2)*e[j]))
    }
  }
  return out
}
// The top storey steps back behind a terrace along the middle of the front.
export const crown=()=>outline().map(([u,v])=>u>3.6&&v<17&&v>-36?[3.6,v]:[u,v])
// Floors offered at either stairwell door, the same on every floor: [label, where to stand
// (office frame, y above the plaza), the way to face].
export function stops(top=0){
  return [
    ['Juuksur '+salon.name+' (0. korrus)',{u:-3.7,v:-6,y:0,face:[-1,0]}],
    ['Industry62 (3. korrus)',{u:-3.4,v:stair.v,y:level,face:[1,0]}],
    ['Korter 62 (0. korrus)',{u:-3.9,v:7,y:0,face:[-1,0]}],
    ['Tänavale · Toompuiestee',{u:9,v:0,y:0,face:[1,0]}],
    // B1510: up to the roof, where the paraglider rental stands (glider-rules.js), once the roof's height is known.
    ...top>0?[['Katus · paraplaan',{...roofDoor,y:top,face:[1,0]}]]:[],
  ]
}
// B1510: where the stairwell comes out on the roof, beside the paraglider rental.
export const roofDoor={u:0,v:-9}
// A new style costs the fee once; the same style again is free.
export function haircut(stats,changed){
  if(!changed)return {ok:true,paid:0}
  if(stats.money<salon.fee)return {ok:false,paid:0}
  stats.money-=salon.fee
  return {ok:true,paid:salon.fee}
}
