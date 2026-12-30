// B1444: the housing type of each house of a tile (housing-rules.js), with what facades.js needs to draw it. city.js
// asks once per house; the steps of one LoD2 house share the look of the whole house.
import {eavesOf} from './country-house-rules.js'
import {classify,look,plan,factsIn,seedOf,TYPES,wallOf} from './housing-rules.js'
import {labelsAt} from './areas.js'
import {within} from './roadway.js'
import {kindIn} from './building-kind-rules.js'
import {shopsIn} from './shop-place-rules.js'

// B1786, B1793: the address row of a house with what it is when it is no home (building-kind-rules.js {kind, trade}) as its
// seventh field; lines: the plans of all its pieces. A house without an address gets an empty one to carry it.
export function withUse(t,address,lines){
  // B1902: and the mapped shops in it, if any (use.shops).
  const shops=shopsIn(t.shopAt,lines,within),kind=kindIn(t.kinds,t.x,t.z,lines,within),use=shops.length?{kind:'',...kind,shops}:kind
  return use?[...address||[0,0,'','','',''],use]:address
}

// B2262: the kind of place outside the big cities (server/settled.mjs kindsOf()), by the hectare; null in one of them.
export function placeOf(t,x,z){
  if(!t.settled)return null
  const at=v=>Math.max(0,Math.min(2,Math.round(v/100)+1)),k=t.settled[at(z-t.z)*3+at(x-t.x)]
  return k==='-'?null:+k
}
// t: the tile (x, z, areas, housing rows); street(x,z): metres to the nearest street. Returns house(block, address,
// whole) → {type, …look, eaves, front} or null; front(wall) scores a wall by how near the street it faces.
export function houses(t,street=()=>0){
  const front=s=>street((s.a.x+s.b.x)/2+s.nx*4,(s.a.y+s.b.y)/2+s.nz*4)
  const places=new Map(),done=new WeakMap(),lod2=new Set(t.sources?.houses||[])
  // The district and quarter, the same for a 40 m cell.
  const where=(x,z)=>{
    const key=Math.round(x/40)+','+Math.round(z/40)
    if(!places.has(key))places.set(key,t.areas?.length?labelsAt(t.areas,x,z):['','','',''])
    return places.get(key)
  }
  return (b,address,whole)=>{
    const own=whole||b
    if(done.has(own))return done.get(own)
    const line=own.line,{area,length,width}=plan(line)
    let x=0,z=0
    for(const p of line){x+=p[0];z+=p[1]}
    x/=line.length;z/=line.length
    const facts=factsIn(t.housing,t.x,t.z,line,within)||{}
    // B1609: a block that says its own style (farm-yard-rules.js) keeps it.
    const type=TYPES[own.style||b.style]?own.style||b.style:classify({h:own.h,eaves:b.eaves,measured:lod2.has(b),levels:facts.levels,roof:facts.roof,year:facts.year,material:facts.material||(whole?whole.address:address)?.[5]||'',
      kind:(whole?whole.address:address)?.[4]||'',use:(whole?whole.address:address)?.[6],labels:where(x,z),area,length,width,place:placeOf(t,x,z),etak:b.etak||0})
    const house=type?{...look(type,seedOf(line[0])),eaves:TYPES[type].box?undefined:TYPES[type].country?eavesOf(type,own.h,b.eaves):b.eaves??(TYPES[type].low&&type!=='farmbuilding'&&own.h>4.2?wallOf(own.h):undefined),length,width,front,trade:(whole?whole.address:address)?.[6]?.trade}:null
    done.set(own,house)
    return house
  }
}
