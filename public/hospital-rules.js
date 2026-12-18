// B1079: the first hospital is the fictional Kalamaja clinic. The others stand at their
// OSM spots (© OpenStreetMap contributors, ODbL 1.0, 2026-12-17), with the door on their mapped
// footprint and a spot on the pavement outside it from tools/place-hospitals.mjs. a faces away from the door.
// B1306: the hospitals of Pärnu, Paide, Kuressaare, Haapsalu and Võru, now that the tiles cover those towns, and the
// health centres named after their place (kind 'centre', OSM 2026-12-18), placed the same way.
import {hospital} from './service-places.js'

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
  {"name":"Pärnu haigla","city":"Pärnu","door":[-9662.8,117106.5],"at":[-9665.3,117107.2],"a":1.856},
  {"name":"Järvamaa haigla","city":"Paide","door":[48226.2,60586.8],"at":[48223.6,60586.9],"a":1.59},
  {"name":"Kuressaare haigla","city":"Kuressaare","door":[-131401.6,131378.1],"at":[-131400,131376.1],"a":-0.666},
  {"name":"Läänemaa haigla","city":"Haapsalu","door":[-68018.1,55037.5],"at":[-68018.7,55035],"a":0.235},
  {"name":"Lõuna-Eesti haigla","city":"Võru","door":[136456.8,177739.3],"at":[136459.1,177738.2],"a":-1.148},
  {"name":"Haabersti Tervisekeskus","city":"Tallinn","kind":"centre","door":[-4766,2148.5],"at":[-4768.2,2149.9],"a":2.172},
  {"name":"Mustamäe Tervisekeskus","city":"Tallinn","kind":"centre","door":[-3684.5,4281],"at":[-3684.5,4278.4],"a":0.018},
  {"name":"Nõmme Tervisekeskus","city":"Tallinn","kind":"centre","door":[-2669.4,5800.1],"at":[-2666.9,5799.3],"a":-1.247},
  {"name":"Põhja-Tallinna Tervisekeskus","city":"Tallinn","kind":"centre","door":[-2223.9,-1291.4],"at":[-2225.7,-1293.4],"a":0.743},
  {"name":"Karulaugu tervisekeskus","city":"Tallinn","kind":"centre","door":[5368.4,-7571.3],"at":[5370.9,-7571.6],"a":-1.454},
  {"name":"Saku Tervisekeskus","city":"Saku","kind":"centre","door":[-3865.5,16342.9],"at":[-3862.9,16342.9],"a":-1.566},
  {"name":"Kohila tervisekeskus","city":"Kohila","kind":"centre","door":[1201.4,29882.5],"at":[1198.8,29882.6],"a":1.611},
  {"name":"Raatuse Tervisekeskus","city":"Tartu","kind":"centre","door":[118084.6,114697.8],"at":[118083.6,114695.4],"a":0.402},
  {"name":"Tartu Tervisekeskus","city":"Tartu","kind":"centre","door":[120939.7,115609.3],"at":[120937.7,115607.7],"a":0.914},
  {"name":"Rakvere tervisekeskus","city":"Rakvere","kind":"centre","door":[92814.6,8259.1],"at":[92812,8259.3],"a":1.627},
  {"name":"Jõgeva Tervisekeskus","city":"Jõgeva","kind":"centre","door":[96204.3,74849.5],"at":[96205.2,74852],"a":-2.778},
  {"name":"Pärnu Kesklinna Tervisekeskus","city":"Pärnu","kind":"centre","door":[-11815.2,117714.2],"at":[-11816.6,117716.3],"a":2.549},
  {"name":"Võru Tervisekeskus","city":"Võru","kind":"centre","door":[136463.8,173113.9],"at":[136461.5,173112.6],"a":1.028},
  {"name":"Otepää Tervisekeskus","city":"Otepää","kind":"centre","door":[105576.9,151244.4],"at":[105579.2,151245.6],"a":-2.073},
  {"name":"Tõrva Tervisekeskus","city":"Tõrva","kind":"centre","door":[72029.2,158481.7],"at":[72030.8,158483.7],"a":-2.491},
  {"name":"Kivi-Vigala Tervisekeskus","city":"Vigala","kind":"centre","door":[-20842.1,80956.4],"at":[-20840.5,80954.4],"a":-0.661},
].map(({name,city,kind='hospital',door,at,a})=>({name,city,kind,x:at[0],z:at[1],a,y:.1,door:{x:door[0],z:door[1]}}))
const home={...hospital,city:'Tallinn',kind:'hospital'}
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
