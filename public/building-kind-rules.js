// B1786, B1793: what a building is when it is no home, so a DIY store or a university does not wear the balconies and
// flower boxes of a block of flats. The kind comes from the building's own tag, else from a shop or a school mapped in
// its plan, else from the smallest area it stands in (a campus, a retail park, a works). tools/pack-building-kinds.mjs
// applies pickKind to the OSM extract (server/building-kinds.json.gz); the game only looks up the points in a plan.
// Pure.

// The kinds, their codes fixed in the packed file: teach (schools, universities, hospitals), store (a big low shop box),
// and two softer ones, office and works, which only take a flats' look off a house and leave any other alone.
export const KINDS=['','teach','store','office','works']
// What a store sells, for its sign (parody-names.js signNames).
export const TRADES=['toit','raud','sisustus','elektroonika','riided','sport','loom','lilled']
export const codeOf=(kind,trade)=>KINDS.indexOf(kind)+8*Math.max(0,TRADES.indexOf(trade))
export const decodeKind=code=>({kind:KINDS[code%8]||'',trade:TRADES[code>>3]||TRADES[0]})

// Homes whatever stands round them or on their ground floor.
export const isHome=tag=>/^(apartments|residential|dormitory|house|detached|semidetached_house|terrace|bungalow|cabin|allotment_house|farm|hostel|hotel|barracks|houseboat|static_caravan)$/.test(tag)
const TEACH=/^(university|college|school|kindergarten|hospital)$/
const SHOP=/^(retail|supermarket)$/
// Small things on a campus or in a works' yard, and what has a look of its own.
const plain=tag=>tag==='yes'||tag==='public'||tag==='civic'||tag==='commercial'||tag==='office'
const TRADE={doityourself:'raud',hardware:'raud',trade:'raud',building_materials:'raud',tiles:'raud',paint:'raud',bathroom_furnishing:'raud',
  furniture:'sisustus',interior_decoration:'sisustus',kitchen:'sisustus',bed:'sisustus',lighting:'sisustus',flooring:'sisustus',
  electronics:'elektroonika',appliance:'elektroonika',computer:'elektroonika',sports:'sport',outdoor:'sport',bicycle:'sport',
  pet:'loom',garden_centre:'lilled',clothes:'riided',department_store:'riided',supermarket:'toit',wholesale:'toit',mall:'toit'}
// Shops that fill a big hall by themselves.
const BIG=/^(doityourself|hardware|trade|building_materials|furniture|supermarket|wholesale|mall|department_store|garden_centre|electronics|car|sports)$/
// A shop box: at least so many square metres of plan, and at most so high (metres; storeys where no height is known).
export const BOX={m2:700,h:14,levels:3}
const values=(list,key)=>list.filter(f=>f.startsWith(key+'=')).map(f=>f.slice(key.length+1))

// b: {building (its tag), own and inside ([key=value] of the building and of the places in its plan), area (key=value of
// the smallest area round it), m2, h, levels}. Returns {kind, trade}.
export function pickKind({building='yes',own=[],inside=[],area='',m2=0,h=0,levels=0}){
  const none={kind:'',trade:''}
  if(isHome(building)||own.some(f=>/^tourism=(hotel|hostel|guest_house|apartment|chalet)$/.test(f)))return none
  const low=levels?levels<=BOX.levels&&!(h>BOX.h):h?h<=BOX.h:true
  const shops=[...values(own,'shop'),...values(inside,'shop')],main=values(own,'shop')[0]||shops.find(s=>BIG.test(s))
  const trade=TRADE[main]||TRADE[shops.find(s=>TRADE[s])]||'toit'
  // The building's own tag.
  if(TEACH.test(building))return {kind:'teach',trade:''}
  if(m2>=BOX.m2&&low&&SHOP.test(building))return {kind:'store',trade}
  if(!plain(building))return none
  const amenity=values(own,'amenity')[0]
  if(TEACH.test(amenity)||values(own,'healthcare').includes('hospital'))return {kind:'teach',trade:''}
  // A shop or a school mapped in the plan. A high house with one may be flats with a shop on the ground floor.
  if(m2>=BOX.m2&&low&&main&&BIG.test(main))return {kind:'store',trade}
  if((levels||h/3.3)<=4&&(levels||h)&&values(inside,'amenity').some(a=>TEACH.test(a))&&m2>=250)return {kind:'teach',trade:''}
  if(own.some(f=>f.startsWith('office=')))return {kind:'office',trade:''}
  if(own.some(f=>/^(craft|industrial)=|^man_made=works$/.test(f)))return {kind:'works',trade:''}
  // The area round it.
  if(own.some(f=>/^(leisure=(stadium|pitch|track)|man_made=|railway=|amenity=(parking|bicycle_parking|shelter|place_of_worship|fuel|recycling|toilets)$)/.test(f)))return none
  const [key,what]=area.split('=')
  if(m2>=100&&(key==='amenity'||what==='education'))return {kind:'teach',trade:''}
  if(what==='retail')return m2>=BOX.m2&&low?{kind:'store',trade}:{kind:'office',trade:''}
  if(what==='commercial')return {kind:'office',trade:''}
  if(m2>=150&&(what==='industrial'||what==='railway'))return {kind:'works',trade:''}
  return none
}

// The kind of the building of a plan: rows [dx, dz, code] in decimetres from the tile centre (tx, tz); inside(line,x,z)
// the plan test. A plan that takes in the points of two buildings goes by the most of them.
export function kindIn(rows,tx,tz,lines,inside){
  if(!rows?.length)return null
  const count=new Map()
  for(const line of lines){
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
    for(const [x,z] of line){if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
    for(let k=0;k+2<rows.length;k+=3){
      const x=tx+rows[k]/10,z=tz+rows[k+1]/10
      if(x<x0||x>x1||z<z0||z>z1||!inside(line,x,z))continue
      count.set(rows[k+2],(count.get(rows[k+2])||0)+1)
    }
  }
  let best=null
  for(const [code,n] of count)if(!best||n>best[1])best=[code,n]
  return best&&decodeKind(best[0])
}
