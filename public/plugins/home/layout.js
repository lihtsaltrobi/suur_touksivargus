// Pure layout rules are shared by the client preview and the room validator.
export const catalog=[
  {name:'Bed',price:25,w:2,d:1,h:.75},
  {name:'Table',price:15,w:2,d:1,h:.8},
  {name:'Sofa',price:20,w:2,d:1,h:1.15},
  {name:'Wall',price:5,w:2,d:.2,h:3.3},
  {name:'Shelf',price:12,w:1,d:.5,h:1.85},
  {name:'Plant',price:8,w:1,d:1,h:1.2}
]
export const dimensions=level=>({width:14+4*level,depth:12+2*level})
export function bounds({type,turn=0}){
  const {w,d}=catalog[type]
  return turn%2?{w:d,d:w}:{w,d}
}
export function overlaps(a,b){
  const first=bounds(a),second=bounds(b)
  // Perpendicular partitions may meet at their ends.
  const trim=a.type===3&&b.type===3?.101:0
  return Math.abs(a.x-b.x)<(first.w+second.w)/2-trim&&Math.abs(a.z-b.z)<(first.d+second.d)/2-trim
}
export function canPlace(item,items,level){
  const {width,depth}=dimensions(level),{w,d}=bounds(item)
  const {x,z}=item
  if(Math.abs(x)+w/2>width/2||Math.abs(z)+d/2>depth/2)return false
  if(Math.abs(x)<w/2+.5&&Math.abs(z-3)<d/2+.5)return false
  return !items.some(other=>overlaps(item,other))
}
export function validLayout({items,level=0}){
  if(![0,1,2,3].includes(level)||!Array.isArray(items)||items.length>100)return false
  const checked=[]
  for(const item of items){
    if(!item||!Number.isInteger(item.type)||!catalog[item.type]||
       ![0,1,2,3].includes(item.turn??0)||![item.x,item.z].every(n=>Number.isFinite(n)&&Number.isInteger(2*n))||
       !canPlace(item,checked,level))return false
    checked.push(item)
  }
  return true
}