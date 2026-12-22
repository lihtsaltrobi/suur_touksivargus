// B1160: the still door a tile draws with its places (places.js entrances: frame, leaf, window, knob) is batched with
// the tile. Whoever stands a moving door in its place hides those parts, and several may at once: a room behind it
// (interiors.js, all of them) and a swinging leaf (doors.js, the leaf's). A part shows again only when nobody hides it.
const hidden=new Float32Array(16)
export function cover(d,who,on,which=null){
  const parts=d.shut?.parts||[]
  if(!parts.length)return
  const by=d.covers??=new Map()
  if(on)by.set(who,which||parts.map((_,i)=>i));else by.delete(who)
  put(d)
}
// B1737: the door's still parts were made anew (places.js) while it is the same door: what is hidden stays hidden.
export function rehang(d,shut){
  d.shut=shut;d.kept=null
  if(d.covers?.size)put(d)
}
function put(d){
  const by=d.covers
  d.shut.parts.forEach(({mesh,i},n)=>{
    const want=[...by.values()].some(list=>list.includes(n)),a=mesh.instanceMatrix.array
    d.kept??=[]
    if(want&&!d.kept[n]){d.kept[n]=a.slice(i*16,i*16+16);a.set(hidden,i*16)}
    else if(!want&&d.kept[n]){a.set(d.kept[n],i*16);d.kept[n]=null}
    else return
    mesh.instanceMatrix.needsUpdate=true
  })
}
