// B1442: the pure part of tools/pack-shops.mjs, shared with its tests: which OSM shops become game shops, the door on
// the street side of the house a shop is in, and the made-up name. Coordinates are game metres (projection.js).
import {inside,distance} from '../public/city.js'
import {frontageFor} from '../public/places.js'
import {chains,shopWords} from '../public/parody-names.js'

// OSM shop=* (and amenity=pharmacy) to the game's kinds of shop (public/shop-room-rules.js types). Services (hair,
// laundry, cars, travel) and the malls themselves stay out.
const groups={
  toit:['supermarket','convenience','greengrocer','butcher','deli','seafood','frozen_food','farm','health_food','dairy','cheese','food','spices','general','organic','nuts'],
  kiosk:['kiosk','newsagent','tobacco','e-cigarette','lottery','ticket'],
  riided:['clothes','fashion','boutique','fashion_accessories','bag','leather','fabric','wool','tailor','baby_goods'],
  kingad:['shoes'],
  apteek:['pharmacy','chemist','medical_supply','herbalist','nutrition_supplements','hearing_aids'],
  ilu:['cosmetics','perfumery','beauty','jewelry','optician','watches'],
  elektroonika:['electronics','computer','mobile_phone','hifi','appliance','camera','video_games','electrical','telecommunication'],
  raud:['hardware','doityourself','paint','houseware','trade','tools','bathroom_furnishing','locksmith','kitchen'],
  sisustus:['furniture','interior_decoration','lighting','bed','carpet','curtain'],
  pagar:['bakery','confectionery','pastry','chocolate','coffee','tea'],
  lilled:['florist','garden_centre'],
  raamat:['books','stationery','gift','toys','art','music','games','hobby','craft','frame','model','anime','party'],
  alko:['alcohol','wine','beverages','brewing_supplies'],
  kalts:['second_hand','charity','antiques','pawnbroker'],
  loom:['pet'],
  sport:['sports','outdoor'],
}
export const kindOf=Object.fromEntries(Object.entries(groups).flatMap(([k,list])=>list.map(s=>[s,k])))
export function keyOf(tags={}){
  if(tags.amenity==='pharmacy')return 'apteek'
  return kindOf[tags.shop]||null
}
// The ground floor: no level, or level 0 among those given. A shop upstairs or in a basement has no street door.
export const onGround=tags=>tags.level==null||tags.level===''||String(tags.level).split(/[;,]/).some(v=>+v===0)
// The five central districts (B1442: Kesklinn with Vanalinn, Põhja-Tallinn with Kalamaja, Kristiine, Mustamäe, Lasnamäe).
export const districts=['Kesklinna linnaosa','Põhja-Tallinna linnaosa','Kristiine linnaosa','Mustamäe linnaosa','Lasnamäe linnaosa']

export function bounds(b){
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
  for(const [x,z] of b.line){if(x<minX)minX=x;if(x>maxX)maxX=x;if(z<minZ)minZ=z;if(z>maxZ)maxZ=z}
  return {...b,minX,maxX,minZ,maxZ}
}
export function area(line){
  let s=0
  for(let i=1;i<line.length;i++)s+=line[i-1][0]*line[i][1]-line[i][0]*line[i-1][1]
  return Math.abs(s/2)
}
// The street a door faces: walking straight out from the door, the first named street or road (3 m or wider) within
// reach metres, before any house. Its distance, or Infinity.
export const streetWay=w=>w.width>=3||!!w.name
export function facing(d,blocks,ways,reach=40){
  const nx=Math.sin(d.a),nz=Math.cos(d.a),streets=ways.filter(streetWay)
  for(let s=0;s<=reach;s+=.5){
    const x=d.x+nx*s,z=d.z+nz*s
    if(s>.5&&blocks.some(b=>inside(b,x,z,0)))return Infinity
    if(streets.some(w=>distance(w.line,x,z,w.width/2+.6)<w.width/2+.5))return s
  }
  return Infinity
}
// Whether a point stands on a carriageway: within half the width of a street or road that cars use.
export const onRoad=(ways,x,z)=>ways.some(w=>w.width>=3&&distance(w.line,x,z,w.width/2+1)<w.width/2+.2)
// The door of a shop at point pt in house host: on an outer wall at least 3 m long, 1.1 m out on the pavement (as
// places.js frontageFor puts it), clear of other houses, off the carriageway and facing a street. At the mapped entrance
// on that wall when there is one; otherwise on the wall nearest the shop point that faces a street, preferring a
// near street. Gives {x,z,a (outward), face:{x,z} (on the wall), entrance, street (metres)} or null.
export function doorFor(pt,host,blocks,ways,entrances=[]){
  let best=null
  const line=host.line
  for(let i=1;i<line.length;i++){
    const [x0,z0]=line[i-1],[x1,z1]=line[i],dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz)
    if(len<1.9)continue
    for(const side of [-1,1]){
      const nx=side*dz/len,nz=-side*dx/len,mx=(x0+x1)/2,mz=(z0+z1)/2
      if(inside(host,mx+.1*nx,mz+.1*nz,0))continue
      // Where along the wall: the mapped entrance on it (an entrance is a corner of the outline in OSM, so it may be
      // the wall's end: the door goes up to a metre along, as places.js keeps 0.8 m from the ends), else the shop
      // point's foot, 1.5 m from the corners of a wall 3 m or longer.
      const at=[]
      for(const [ex,ez] of entrances){
        const t=((ex-x0)*dx+(ez-z0)*dz)/len,gap=Math.abs((ex-x0)*nx+(ez-z0)*nz),f=Math.max(.9,Math.min(len-.9,t))
        if(gap<.8&&t>-.3&&t<len+.3&&Math.abs(f-t)<1.05)at.push({f:f/len,entrance:true})
      }
      if(len>=3)at.push({f:Math.max(1.5/len,Math.min(1-1.5/len,((pt.x-x0)*dx+(pt.z-z0)*dz)/(len*len))),entrance:false})
      for(const q of at){
        const fx=x0+dx*q.f,fz=z0+dz*q.f,d={x:fx+nx*1.1,z:fz+nz*1.1,a:Math.atan2(nx,nz)}
        if(blocks.some(b=>inside(b,d.x,d.z,.65))||onRoad(ways,d.x,d.z))continue
        const street=facing(d,blocks,ways)
        if(street===Infinity)continue
        const far=Math.hypot(fx-pt.x,fz-pt.z)
        const score=(q.entrance?-1000+far:far)+street*.5
        if(!best||score<best.score)best={...d,face:{x:fx,z:fz},entrance:q.entrance,street,score}
      }
    }
  }
  return best
}
// The point the game's places.js frontageFor turns into that door: 0.6 m inside the wall behind it.
export const spotOf=d=>({x:+(d.face.x-.6*Math.sin(d.a)).toFixed(2),z:+(d.face.z-.6*Math.cos(d.a)).toFixed(2)})
// Whether places.js puts the door there from that point (the houses as the game has them).
export function agrees(spot,d,blocks){
  const g=frontageFor(spot,blocks,inside)
  return !!g&&Math.hypot(g.x-d.x,g.z-d.z)<.35&&Math.abs(Math.atan2(Math.sin(g.a-d.a),Math.cos(g.a-d.a)))<.05
}
// A made-up name: a chain keeps its parody and sign; others get a stem and a word of their kind, picked by the OSM id
// and never one already taken or the real name of any shop (real: lower-case real names).
export function nameFor(tags,key,id,taken,real){
  for(const v of [tags.brand,tags.name])if(v){const c=chains.find(c=>c.match.test(v.trim()));if(c)return {name:c.name,sign:c.sign}}
  const {stems,nouns}=shopWords,words=nouns[key],n=stems.length*words.length
  for(let k=0;k<n;k++){
    const h=(Math.abs(id)*7919+k*104729)%n,name=stems[h%stems.length]+' '+words[Math.floor(h/stems.length)]
    if(!taken.has(name)&&!real.has(name.toLowerCase()))return {name}
  }
  return null
}
