// B898: the Ida-Virumaa industrial sites. Positions come from OpenStreetMap (node and way ids below);
// what happens there is made up and playful. Pure data and geometry, so node tests can check them.
import {project} from './projection.js'

const at=(lon,lat)=>{const [x,z]=project([lon,lat]);return {x:+x.toFixed(1),z:+z.toFixed(1)}}
const off=(q,dx,dz)=>({x:+(q.x+dx).toFixed(1),z:+(q.z+dz).toFixed(1)})
// Kohtla-Järve oil plant: man_made=chimney nodes 1209768122, 13758657631 (north pair) and 13758661306,
// 13758661307 (south pair). Shown as plain striped chimneys under a made-up name, no company marks.
export const chimneys=[[27.241983,59.395369],[27.242155,59.39514],[27.241047,59.388541],[27.240052,59.387629]].map(([lon,lat])=>({...at(lon,lat),h:62,r:2.6}))
export const plant={...off(chimneys[0],-14,28),name:'Õlitehase korstnad'}
// The miners' monument "Au tööle" on Keskallee, historic=monument node 14255554263: a simple statue.
export const monument={...at(27.282287,59.400706),name:'Kaevurite mälestusmärk'}
// The Estonia mine's surface site, landuse=industrial way 220788117 by Estonia village. The mine train
// starts here: the marker stands at the lift house door, the building north of it.
export const mine={...at(27.392338,59.20166),name:'Estonia kaevandus'}
// Sillamäe industrial area, landuse=industrial way 107224374: a fictional colour-sorting works.
export const works={...at(27.742111,59.40322),name:'Sillamäe värvitehas'}

// None of the sites has a train stop or a mapped road in the game, so a works bus runs from beside the
// Jõhvi platform (rail.js stop, 9 m out from the track side, 24 m back, clear of the station house) to
// a stop at each site and back. Jõhvi: x 151858.39, z 4540.6, heading 3.13397.
const johvi={x:151858.39,z:4540.6,a:3.13397}
const side=(s,d,along)=>({x:+(s.x+d*Math.sin(s.a)+along*Math.cos(s.a)).toFixed(1),z:+(s.z+d*Math.cos(s.a)-along*Math.sin(s.a)).toFixed(1)})
export const busStops=[
  {id:'johvi',name:'Jõhvi jaam',...side(johvi,9,-24)},
  {id:'plant',name:'Kohtla-Järve · õlitehas',...off(plant,-6,4)},
  {id:'monument',name:'Kohtla-Järve · Keskallee',...off(monument,9,6)},
  {id:'mine',name:'Estonia kaevandus',...off(mine,-9,8)},
  {id:'works',name:'Sillamäe · värvitehas',...off(works,10,9)},
]
// Where a rider steps off: 2.5 m from the pole, towards the site (or the platform).
export function alight(stop){
  const to={johvi,plant,monument,mine,works}[stop.id],dx=to.x-stop.x,dz=to.z-stop.z,d=Math.hypot(dx,dz)||1
  return {x:+(stop.x+dx/d*2.5).toFixed(2),z:+(stop.z+dz/d*2.5).toFixed(2),a:Math.atan2(-dx,-dz)}
}
// The sights for the map (spots.js).
export const sights=[{name:plant.name+' · Kohtla-Järve',x:plant.x,z:plant.z},{name:monument.name+' · Kohtla-Järve',x:monument.x,z:monument.z},
  // B1432: route to the forecourt, sharing the existing factory marker.
  {name:'Tuumapommi makett · Sillamäe',x:works.x,z:works.z+5,badge:false}]
