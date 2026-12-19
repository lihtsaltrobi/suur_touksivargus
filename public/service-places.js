import {E,N} from './projection.js'
import {within} from './roadway.js'
import {gunStall} from './market-front.js'
import {gunStall as stallName} from './parody-names.js'

// Fictional premises on vacant plots beside streets in the bundled map (B1058).
// Local +z faces the road. Map pins, interaction and respawn all use the same
// pavement point 2.6 m beyond the front wall, looking away from the building.
function site(name,cx,cz,angle,w,d,h){
  const at=v=>({x:cx+Math.sin(angle)*v,z:cz+Math.cos(angle)*v})
  return {name,cx,cz,angle,w,d,h,door:at(d/2),...at(d/2+2.6),a:angle-Math.PI,y:.1}
}
export const hospital=site('Haigla · Vana-Kalamaja',209.62,-720.27,1.3541,12,10,7.8)
export const armory=site('Relvapood',-947.31,-1536.73,2.4518,9,7,4.2)
// B1449: a stall in Balti jaama turg sells the same as the Kopli armory, so the city centre is not a long ride away.
export const stall={name:stallName+' · relvad Balti jaama turul',...gunStall.counter,y:.1}
export const gunShops=[armory,stall]

// B997: In-ADS address points in EPSG:3301 (sources in README). The last
// column faces the entrance towards the local approach, in world radians.
export const shelters=[
  ['Tallinn','Paljassaare tee 85',540559.61,6592640.14,1.35],
  ['Tartu','Lemmiku 5',660633.25,6475495.77,1.93],
  ['Haapsalu','Viigardi, Vilkla',476810.47,6527696.64,1.97],
  ['Pärnu','Raba 32',530517.97,6474094.5,1.24],
  ['Kuressaare','Kalevi 1b',412201.2,6459051.36,0.56],
  ['Võru','Lühike 3',679712.28,6415402.1,3.65], // B1400: 2 m along the house, clear of the shed built onto its end
  ['Viljandi','Tüma, Mustivere',591155.19,6470991.21,6.08],
  ['Valga','Laatsi 11a',623851.62,6405004.55,1.33],
  ['Piira','Paemurru tee 14',636940.5,6581006.01,4.06],
].map(([town,address,east,north,angle])=>({
  ...site('Varjupaik · '+town,east-E,N-north,angle,11,8,4.7),address
}))
export const shelter=shelters[0]
export const services=[hospital,armory,...shelters]
// B1070: a fictional harm-reduction health point (needle exchange, advice, first aid) in a converted container on the
// green inside the Kopli tram terminus loop, its door to the footpath from the stop. The lot holds the container
// (6.06 × 2.44 m) with the sharps box at one end and the bench at the other. Drawn by service-art.js healthPointArt.
export const healthPoint=site('Tervisepunkt Kajakas',-3784.4,-2507.1,.0669,9.2,2.44,2.59)

// A footprint belongs to the tile of its first vertex, sometimes next door.
// Replace only the building containing the address, never its neighbours.
export function shelterLots(blocks,x,z){
  const near=shelters.filter(s=>Math.abs(s.cx-x)<=450&&Math.abs(s.cz-z)<=450)
  if(!near.length||!blocks)return blocks
  return blocks.filter(b=>!near.some(({cx,cz})=>within(b.line,cx,cz)&&!b.holes?.some(h=>within(h,cx,cz))))
}
