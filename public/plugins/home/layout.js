// Pure apartment rules, shared by the design view and the server's validator.
// Sizes are footprints in metres on the half-metre grid, h is the walk-blocking height.
export const catalog={
  sofa:{name:'Sofa',w:2,d:1,h:.9},
  armchair:{name:'Armchair',w:1,d:1,h:.9},
  bed:{name:'Bed',w:1.5,d:2,h:.6},
  table:{name:'Table',w:1.5,d:1,h:.75,kind:'table'},
  // B859: more tables, each with its own silhouette, so a flat can be a café, a workshop or a dining room.
  cafe:{name:'Kohvikulaud',w:1,d:1,h:.75,kind:'table'},
  dining:{name:'Tammepuust söögilaud',w:2.5,d:1,h:.76,kind:'table'},
  glass:{name:'Klaasist diivanilaud',w:1.5,d:.5,h:.42,kind:'table'},
  low:{name:'Madal jaapani laud',w:1,d:1,h:.35,kind:'table'},
  trestle:{name:'Pukklaud',w:2,d:1,h:.9,kind:'table'},
  side:{name:'Väike kõrvallaud',w:.5,d:.5,h:.55,kind:'table'},
  chair:{name:'Chair',w:.5,d:.5,h:.9},
  counter:{name:'Kitchen counter',w:1,d:.5,h:.92},
  stove:{name:'Stove',w:.5,d:.5,h:.92},
  fridge:{name:'Fridge',w:1,d:.5,h:1.85},
  tv:{name:'TV',w:1.5,d:.5,h:1.1},
  lamp:{name:'Lamp',w:.5,d:.5,h:1.6},
  plant:{name:'Plant',w:.5,d:.5,h:1.1},
  rug:{name:'Rug',w:2,d:1.5,h:0,flat:true},
  shelf:{name:'Shelf',w:1,d:.5,h:1.85},
  desk:{name:'Desk',w:1.5,d:.5,h:.76},
  wardrobe:{name:'Wardrobe',w:1.5,d:.5,h:2}
}
export const floors={wood:'Wood',tile:'Tiles',carpet:'Carpet',concrete:'Concrete'}
export const room={width:12,depth:10,spawn:{x:0,z:3.5}}
export const maxItems=60
export const flatPrice=75 // B1624: the key at the door; the server charges it when the flat is made
export const fresh=()=>({wall:'#e9dcc6',floor:'wood',tint:'#b98457',items:[]})
export const hex=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s)
export const half=n=>Math.round(n*2)/2
// The footprint swaps width and depth on a quarter turn.
export function bounds({t,r=0}){
  const {w,d}=catalog[t]
  return r%2?{w:d,d:w}:{w,d}
}
// Snap so the item's edges, not its centre, land on grid lines, then keep it inside the walls.
// rm is the room: Korter 62 by default, a bought home (B912) passes its own size.
export function snap(t,r,x,z,rm=room){
  const {w,d}=bounds({t,r}),W=rm.width/2,D=rm.depth/2
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
  return {t,r,x:clamp(half(x-w/2),-W,W-w)+w/2,z:clamp(half(z-d/2),-D,D-d)+d/2}
}
export const rotate=(item,rm)=>snap(item.t,((item.r||0)+1)%4,item.x,item.z,rm)
export const onGrid=item=>{
  const {w,d}=bounds(item)
  return Number.isInteger((item.x-w/2)*2)&&Number.isInteger((item.z-d/2)*2)
}
export function overlaps(a,b){
  if(catalog[a.t].flat!==catalog[b.t].flat)return false
  const first=bounds(a),second=bounds(b)
  return Math.abs(a.x-b.x)<(first.w+second.w)/2-1e-6&&Math.abs(a.z-b.z)<(first.d+second.d)/2-1e-6
}
// Inside the walls, clear of the spawn point by the door and of every other item.
export function canPlace(item,items,rm=room){
  const {w,d}=bounds(item),{x,z}=item
  if(Math.abs(x)+w/2>rm.width/2+1e-6||Math.abs(z)+d/2>rm.depth/2+1e-6||!onGrid(item))return false
  if(!catalog[item.t].flat&&Math.abs(x-rm.spawn.x)<w/2+.5&&Math.abs(z-rm.spawn.z)<d/2+.5)return false
  // B1559: a home with a floor plan: nothing across a partition, in the sauna or in a door's passage.
  const across=b=>Math.abs(x-b.x)<(w+b.w)/2-1e-6&&Math.abs(z-b.z)<(d+b.d)/2-1e-6
  if(rm.walls?.some(across)||rm.keep?.some(across))return false
  return !items.some(other=>other!==item&&overlaps(item,other))
}
// Returns a clean copy of a layout from the network, or null. Unknown fields are dropped.
export function validLayout(v,rm=room){
  if(!v||typeof v!=='object'||!hex(v.wall)||!hex(v.tint)||typeof v.floor!=='string'||!Object.hasOwn(floors,v.floor)||!Array.isArray(v.items)||v.items.length>maxItems)return null
  const items=[]
  for(const o of v.items){
    if(!o||typeof o!=='object'||typeof o.t!=='string'||!Object.hasOwn(catalog,o.t)||![0,1,2,3].includes(o.r??0)||
      ![o.x,o.z].every(n=>Number.isFinite(n)&&Math.abs(n)<20))return null
    const item={t:o.t,r:o.r??0,x:o.x,z:o.z}
    if(!canPlace(item,items,rm))return null
    items.push(item)
  }
  return {wall:v.wall.toLowerCase(),floor:v.floor,tint:v.tint.toLowerCase(),items}
}
