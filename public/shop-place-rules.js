// B1902: where the shops of the map stand, so a house gets a shop front only by a real one. A house got shop windows
// along all its walls for its tag "commercial", and one untagged house in five by chance: blocks of flats became rows of
// shops. tools/pack-shop-fronts.mjs packs the shops, eating places and counters of the OSM extract with kindOf into
// server/shop-fronts.json.gz; the game asks which of a house's walls they stand at. Pure.
import {nearestWallPoint} from './facade-kits-rules.js'

// The kinds of a shop's sign (parody-names.js signWords), their places fixed in the packed file; 0: a front with no kind
// known (a bank, a gift shop), whose sign is drawn by lot as before.
export const SHOP_KINDS=['','toit','kiosk','apteek','lilled','juuksur','kohvik','restoran','baar','kingsepp','riided','kingad','raamat','pagar',
  'kalts','optika','remont','ilu','alko','elektroonika','raud','sisustus','loom','sport']
const of=(kind,list)=>list.split(' ').map(t=>[t,kind])
const SHOP=new Map([
  ...of('toit','supermarket convenience greengrocer butcher seafood farm general deli dairy frozen_food health_food'),
  ...of('kiosk','kiosk newsagent tobacco e-cigarette ticket lottery'),...of('apteek','chemist medical_supply'),...of('lilled','florist garden_centre'),
  ...of('juuksur','hairdresser'),...of('kohvik','coffee tea confectionery ice_cream'),...of('kingsepp','shoe_repair locksmith'),
  ...of('riided','clothes boutique fashion fashion_accessories bag jewelry watches tailor fabric sewing baby_goods department_store'),
  ...of('kingad','shoes'),...of('raamat','books stationery copyshop art craft'),...of('pagar','bakery pastry'),
  ...of('kalts','second_hand antiques pawnbroker charity variety_store'),...of('optika','optician hearing_aids'),
  ...of('remont','repair'),...of('ilu','beauty cosmetics perfumery massage tattoo nails'),...of('alko','alcohol wine beverages'),
  ...of('elektroonika','electronics computer mobile_phone hifi appliance photo video_games'),
  ...of('raud','doityourself hardware trade paint tiles building_materials electrical doors tool_hire bathroom_furnishing'),
  ...of('sisustus','furniture interior_decoration houseware kitchen bed lighting curtain flooring carpet'),
  ...of('loom','pet pet_grooming'),...of('sport','sports outdoor bicycle fishing hunting'),
  ...of('','yes gift toys travel_agency dry_cleaning laundry music party frame leather optics nutrition_supplements religion mall')
])
const AMENITY=new Map([['cafe','kohvik'],['ice_cream','kohvik'],['restaurant','restoran'],['fast_food','restoran'],['bar','baar'],['pub','baar'],
  ['nightclub','baar'],['pharmacy','apteek'],['bank',''],['post_office','']])
const CRAFT=new Map([['shoemaker','kingsepp'],['key_cutter','kingsepp'],['electronics_repair','remont'],['tailor','riided'],['bakery','pagar'],['confectionery','pagar']])
// The kind of a place by its tags [key=value], '' for a front of no kind, or null for one without a front on the street (a
// garage, a warehouse, a workshop).
export function kindOf(tags){
  let some=null
  for(const [key,map] of [['shop',SHOP],['amenity',AMENITY],['craft',CRAFT]])for(const t of tags)if(t.startsWith(key+'=')){
    const kind=map.get(t.slice(key.length+1))
    if(kind)return kind
    if(kind==='')some=''
  }
  return some
}
// The shops of a tile from its packed rows [dx, dz (decimetres from the tile's centre), kind] as [{x, z, sign}], and the game's
// own places with a shop's kind (places: {x, z}, kind(place)) that the rows have none for within a few metres.
// B2064: a shop whose piece of the wall a front of the game's own stands on has its window further along the same wall:
// the café in the corner house of Kaarli puiestee, beside Maakler Mõnus (plugins/maakler).
const moved=[{x:513.1,z:666.9,to:[514,680]}]
export function shopsOf(rows,tx,tz,places=[],kind=()=>null){
  const out=[]
  for(let k=0;k+2<(rows?.length||0);k+=3){
    let x=tx+rows[k]/10,z=tz+rows[k+1]/10
    for(const m of moved)if(Math.abs(m.x-x)<.2&&Math.abs(m.z-z)<.2)[x,z]=m.to
    out.push({x,z,sign:SHOP_KINDS[rows[k+2]]||''})
  }
  for(const p of places){const sign=kind(p);if(sign&&!out.some(s=>Math.hypot(s.x-p.x,s.z-p.z)<8))out.push({x:p.x,z:p.z,sign})}
  return out
}
// The shops of a house: those in one of its plans or within reach metres of its wall (a point is often put at the door).
export const REACH=3
export function shopsIn(shops,lines,inside,reach=REACH){
  if(!shops?.length)return none
  let out=none
  for(const line of lines){
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
    for(const [x,z] of line){if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
    for(const s of shops){
      if(s.x<x0-reach||s.x>x1+reach||s.z<z0-reach||s.z>z1+reach||out.includes(s))continue
      if(inside(line,s.x,s.z)||(nearestWallPoint(line,s.x,s.z)?.d??Infinity)<reach)out=out===none?[s]:[...out,s]
    }
  }
  return out
}
const none=Object.freeze([])
// The wall each shop of a house has its front on: walls [{i, a, b}] those of one of its pieces that stand free, line that
// piece's plan. The nearest wall, one by the street before one in the yard (street(x,z): metres to the nearest street).
// Returns [{i, u (metres along it), x, z, sign}]; a shop in another piece of the house is left out.
export function shopDoors(shops,walls,line,inside,street=()=>0,reach=REACH){
  const out=[]
  for(const s of shops||[]){
    const within=inside(line,s.x,s.z)
    let best=null,least=Infinity
    for(const {i,a,b} of walls){
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
      if(len<=3)continue
      const f=Math.max(.8/len,Math.min(1-.8/len,((s.x-a[0])*dx+(s.z-a[1])*dz)/(len*len))),x=a[0]+dx*f,z=a[1]+dz*f,d=Math.hypot(x-s.x,z-s.z)
      if(!within&&d>=reach)continue
      const score=d+.3*Math.min(40,street((a[0]+b[0])/2,(a[1]+b[1])/2))
      if(score<least){least=score;best={i,u:f*len,x,z,sign:s.sign}}
    }
    if(best)out.push(best)
  }
  return out
}
// Which bays of a wall len metres long are shop front: [{from, to}]. at: metres along it of the shops there. A shop takes
// its own bay and one on each side; fronts a bay apart run together, and a short wall is all front.
export function frontsOn(len,bays,at){
  if(!at.length)return []
  if(bays<=4)return [{from:0,to:bays}]
  const taken=new Array(bays).fill(false),out=[]
  for(const u of at){
    const k=Math.min(bays-1,Math.max(0,Math.floor(u/len*bays))),from=Math.max(0,Math.min(k-1,bays-3))
    for(let i=from;i<from+3;i++)taken[i]=true
  }
  for(let i=1;i<bays-1;i++)if(!taken[i]&&taken[i-1]&&taken[i+1])taken[i]=true
  for(let i=0;i<bays;i++)if(taken[i]){if(i&&taken[i-1])out[out.length-1].to=i+1;else out.push({from:i,to:i+1})}
  return out
}
