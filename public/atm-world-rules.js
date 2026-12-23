// B1909: what a tile has for atm-place-rules.js to keep a cash machine off, from the houses and things it draws (solids).
// marks: the tile's big hand-made buildings (landmarks.json), whose entrances and docks stay free. city.js asks for a tile being built, tools/atm-world.mjs for the count over all machines. No page needed.
import {houseOf,boxHouse} from './atm-place-rules.js'
import {outlines,rowsOf,places} from './car-parks-rules.js'
import {grounds,clearings} from './clearings.js'

// The paved ground and the parking places of a tile {x, z, parking, yards}: {lots, bays}.
export function paved(t){
  const rings=[...outlines(t.parking||{},t.x,t.z),...(t.yards||[]).flatMap(y=>y.rings)]
  return {lots:rings.filter(r=>r.length>2).map(line=>houseOf({line})),bays:rowsOf(t.parking||{},t.x,t.z).flatMap(places)}
}
const LOW=2.4 // a wall lower than this has no room for the machine
export function worldOf(solids,{height=()=>0,ways=[],rails=[],trams=[],stops=[],wet,entrances=[],doors=[],spots=[],machines=[],marks=[],lots=[],bays=[]}={}){
  const houses=[],boxes=[]
  for(const b of solids){
    if(b.line){
      if(b.base!==undefined)continue // the floors over a passage: one walks under them
      const [x,z]=b.line[0]
      houses.push({...houseOf(b),wall:b.h-height(x,z)>=LOW})
    }else if(b.base===undefined){
      if(b.w>=3&&b.d>=3&&b.h-height(b.x,b.z)>=LOW)houses.push(boxHouse(b))
      else boxes.push(b)
    }
  }
  return {houses,boxes,lots,bays,ways:ways.filter(w=>!w.tunnel&&w.line?.length>1),closed:(x,z)=>grounds.some(f=>f(x,z))||clearings.some(([u,v,r])=>Math.hypot(x-u,z-v)<r),tracks:[...rails,...trams].filter(l=>!l.tunnel).map(l=>l.line||l),wet,
    doors:[...entrances,...doors],spots:[...stops.map(s=>[s[0]??s.x,s[1]??s.z,4.5]),...spots,...marks.flatMap(e=>[...(e.entrances||[]).map(d=>[d.x,d.z,d.w/2+.6]),...(e.docks||[]).map(d=>[d.x,d.z,d.doors*2+1])])],machines}
}
