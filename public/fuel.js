import {group,box,cyl,orb,sign} from './art.js'
import {carriageway,gap as roadGap} from './roadway.js'

// Petrol stations from OSM amenity=fuel: a canopy over two to four pump
// islands, a shop behind it and a price pylon. The lettering is generic.
export const gap=4.6,reach=8,ramSpeed=8,burnSeconds=90
const green=0x17725c,trim=0xffc21a

// Where everything of one station stands. Rotation a turns local x, the row
// of islands, the way group() does; local +z faces out of the shop.
export function layout(x,z,a,islands,flipped=false){
  const n=Math.max(2,Math.min(4,islands|0)),c=Math.cos(a),s=Math.sin(a)
  const at=(u,v)=>({x:x+u*c+v*s,z:z-u*s+v*c})
  const pumps=[]
  for(let i=0;i<n;i++){
    const q=at((i-(n-1)/2)*gap,0)
    pumps.push({...q,a,id:Math.round(q.x)+','+Math.round(q.z)})
  }
  const width=n*gap+2.4
  return {n,pumps,width,depth:9,shop:at(0,flipped?10:-10),pylon:at(width/2+2.5,5.5)}
}
// The OSM axis has no front or back. Face the shop towards the same
// pumps from the opposite side if the usual site blocks a street (B1023).
export function site(row,ways){
  const [x,z,a]=row,c=Math.cos(a),s=Math.sin(a)
  const blocked=side=>{
    const line=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>{
      const u=i*5.65,v=10*side+j*3.15
      return [x+u*c+v*s,z-u*s+v*c]
    })
    return ways.some(w=>carriageway(w)&&roadGap({line},w)<w.width/2+.5)
  }
  return blocked(-1)&&!blocked(1)?[...row,true]:row
}
// True when (u,v) lies on the forecourt or the shop plot, so a mapped canopy
// or kiosk footprint makes way for the drawn station.
export function covers([x,z,a,islands,flipped],u,v){
  const {width}=layout(x,z,a,islands),c=Math.cos(a),s=Math.sin(a),dx=u-x,dz=v-z
  const lu=dx*c-dz*s,lv=(dx*s+dz*c)*(flipped?-1:1)
  return Math.abs(lu)<width/2+3&&lv>-14&&lv<7
}
// The pump island a vehicle just crashed into at speed, or null: the nearest
// unburned island whose kerb lies within reach of the vehicle's centre.
export function rammed(p,pumps,impact,burned=new Map(),now=0){
  if(!p.ride||impact<ramSpeed)return null
  let best=null,range=3.4
  for(const q of pumps){
    const c=Math.cos(q.a),s=Math.sin(q.a),dx=p.x-q.x,dz=p.z-q.z
    const d=Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-.6),Math.max(0,Math.abs(dx*s+dz*c)-2.2))
    if(d<range&&!(burned.get(q.id)>now)){best=q;range=d}
  }
  return best
}
// Explosion damage at d metres: heavy up close, none beyond reach.
export const harm=d=>Number.isFinite(d)&&d<reach?Math.round(25+45*(1-Math.max(0,d)/reach)):0

function island(g,burnt){
  if(burnt){
    box(g,0x3a3330,0,.11,0,1.2,.22,4.4)
    for(const v of [-1.35,1.35]){
      const d=box(g,0x1d1a18,v>0?.12:-.1,.6,v,.55,1.1,.8);d.rotation.z=v>0?.25:-.18
      orb(g,0xff6a1f,.1,.3,v+.35,.25,.18,.25)
    }
    orb(g,0x2a2624,-.2,.3,0,.9,.35,1.4)
    return
  }
  box(g,0xb8b6ae,0,.11,0,1.2,.22,4.4)
  for(const v of [-1.35,1.35]){
    box(g,0xf2f2ee,0,1,v,.55,1.6,.8)
    box(g,green,0,1.62,v,.58,.32,.84)
    box(g,0x1e2a33,0,1.25,v,.6,.26,.5)
    for(const side of [-.31,.31])box(g,0x15181b,side,.75,v+.28,.05,.75,.05)
  }
  for(const v of [-2.05,2.05])cyl(g,trim,0,.55,v,.2,.7,.2)
}
// Draw one station into tile t and register its solids and pump islands.
export function station(t,row,solid,burned,now){
  const [x,z,a,,flipped]=row,y=t.height(x,z)
  const {n,pumps,width,depth,shop,pylon}=layout(...row)
  const g=group(t.g,x,y,z,a)
  box(g,0xeeeeea,0,5.62,0,width,.28,depth)
  box(g,green,0,5.25,0,width+.12,.52,depth+.12)
  box(g,trim,0,4.96,0,width+.16,.1,depth+.16)
  box(g,0xfff4cf,0,4.92,0,width-1.2,.03,depth-1.6)
  for(const side of [1,-1])sign(g,'TANKLA',0,5.25,side*(depth/2+.08),3.4,.46,'#17725c','#ffffff').rotation.y=side>0?0:Math.PI
  for(let i=0;i<n;i++)cyl(g,0xd9dad5,(i-(n-1)/2)*gap,2.6,0,.4,4.8,.4)
  // The shop: a low box with a glass front towards the pumps.
  const s=group(t.g,shop.x,t.height(shop.x,shop.z),shop.z,flipped?a+Math.PI:a)
  box(s,0xe9e4d8,0,1.8,0,11,3.6,6)
  box(s,green,0,3.72,0,11.3,.36,6.3)
  box(s,0x8fd4e6,-1,1.5,3.01,7.4,2,.06)
  box(s,0x2b3a44,3.6,1.15,3.02,1.5,2.3,.06)
  sign(s,'POOD 24/7',-1,2.95,3.06,3.8,.6,'#17725c','#ffffff')
  sign(s,'PESULA',4.1,2.95,3.06,2.2,.5,'#1d5fa8','#ffffff') // B891: E at the pumps washes the car
  t.solids.push(solid(shop.x,shop.z,11,6,s.position.y+3.9,a))
  // The pylon: name panel and two prices, readable from both directions.
  const py=group(t.g,pylon.x,t.height(pylon.x,pylon.z),pylon.z,a)
  for(const u of [-.7,.7])box(py,0x5b6670,u,1.2,0,.22,2.4,.22)
  box(py,green,0,4.1,0,1.9,3.5,.3)
  for(const side of [1,-1])[['KÜTUS','#17725c','#ffffff',5.3],['95  1,69','#111820','#ffcf3a',4.45],['D  1,59','#111820','#ffcf3a',3.6]].forEach(([label,bg,fg,h])=>{
    sign(py,label,0,h,side*.17,1.7,.62,bg,fg).rotation.y=side>0?0:Math.PI
  })
  t.solids.push(solid(pylon.x,pylon.z,1.9,.4,py.position.y+5.9,a))
  for(const q of pumps){
    const o=group(t.dynamic,q.x,t.height(q.x,q.z),q.z,a),fresh=group(o),burnt=group(o)
    island(fresh,false);island(burnt,true)
    const pump={...q,y:o.position.y,fresh,burnt}
    show(pump,burned.get(q.id)>now)
    t.solids.push({...solid(q.x,q.z,1.2,4.4,o.position.y+1.9,a),pump:q.id})
    t.pumps.push(pump)
  }
}
export function show(pump,burnt){pump.fresh.visible=!burnt;pump.burnt.visible=burnt}
