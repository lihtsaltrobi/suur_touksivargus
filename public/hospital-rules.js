// B1079: where a player who died in the city wakes up. The first entry is the hospital on the office
// frontage (city.js hospital, read live so it may move); the rest are real public hospitals at their
// OSM spots (© OpenStreetMap contributors, ODbL 1.0, 2026-12-17), with the door on their mapped
// footprint and a spot on the pavement outside it from tools/place-hospitals.mjs. a faces away from the door.
import {hospital} from './city.js'

const real=[
  {"name":"Põhja-Eesti Regionaalhaigla","city":"Tallinn","door":[-1798.1,4532.7],"at":[-1796.3,4534.7],"a":-2.407},
  {"name":"Tallinna Lastehaigla","city":"Tallinn","door":[-1790.6,4630],"at":[-1789.1,4632.1],"a":-2.514},
  {"name":"Ida-Tallinna Keskhaigla","city":"Tallinn","door":[1185,1270.9],"at":[1182.5,1271.1],"a":1.66},
  {"name":"Lääne-Tallinna Keskhaigla","city":"Tallinn","door":[-2348.9,786.2],"at":[-2348.6,788.8],"a":-3.01},
  {"name":"Pelgulinna haigla","city":"Tallinn","door":[-1202.7,280.2],"at":[-1204.1,278],"a":0.542},
  {"name":"Tartu Ülikooli Kliinikum","city":"Tartu","door":[116284.5,116089.3],"at":[116282,116090.2],"a":1.902},
  {"name":"Raplamaa haigla","city":"Rapla","door":[3872.1,48012.4],"at":[3869.7,48011.4],"a":1.16},
  {"name":"Narva haigla","city":"Narva","door":[196569,1254.4],"at":[196571.6,1254.5],"a":-1.606},
  {"name":"Viljandi haigla","city":"Viljandi","door":[51612.3,118543.3],"at":[51612.9,118540.8],"a":-0.239},
  {"name":"Rakvere haigla","city":"Rakvere","door":[93597.4,9263.7],"at":[93595,9264.6],"a":1.936},
  {"name":"Ida-Viru keskhaigla","city":"Jõhvi","door":[152305.7,7522.4],"at":[152307.4,7524.5],"a":-2.469},
  {"name":"Valga haigla","city":"Valga","door":[80558.1,183039.9],"at":[80560.6,183039],"a":-1.205},
  {"name":"Jõgeva haigla","city":"Jõgeva","door":[96256.5,74727.4],"at":[96254,74728.2],"a":1.896},
  {"name":"Põlva haigla","city":"Põlva","door":[138260.8,150258.5],"at":[138263.4,150258],"a":-1.397},
].map(({name,city,door,at,a})=>({name,city,x:at[0],z:at[1],a,y:.1,door:{x:door[0],z:door[1]}}))
// Getters, so the frontage hospital follows city.js wherever it stands.
const home={name:'Haigla · Toompuiestee',city:'Tallinn',get x(){return hospital.x},get z(){return hospital.z},get a(){return hospital.a},get y(){return hospital.y}}
export const hospitals=[home,...real]
// Tallinn spans the archive's ~11 km round Balti jaam; one city's hospitals come before a nearer one
// over the border (straight distance is fine otherwise, every other town has one).
const cities={Tallinn:{x:0,z:0,r:11000}}
const cityOf=(x,z)=>Object.keys(cities).find(c=>Math.hypot(x-cities[c].x,z-cities[c].z)<cities[c].r)
export function nearest(x,z,list=hospitals){
  if(!Number.isFinite(x)||!Number.isFinite(z))return list[0]
  const city=cityOf(x,z),own=list.filter(h=>h.city===city)
  let best=null,gap=Infinity
  for(const h of own.length?own:list){const d=Math.hypot(h.x-x,h.z-z);if(d<gap){gap=d;best=h}}
  return best||list[0]
}
// What respawn() copies onto the player: the spot and heading, nothing else.
export const wake=h=>({x:h.x,z:h.z,a:h.a,y:h.y})
