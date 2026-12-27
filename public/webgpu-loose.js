// B1982: what three.js knows of a thing under one material (its RenderObject) listened to the end of that material and of the shape, and so
// both held it, with the thing, its corners and all that it hangs on, for as long as they lived. The game's materials are shared and live
// as long as the page, and nobody ends what three.js knows when a tile is taken down: each house that had ever been in the picture or in
// a map of the sun's stayed in the memory, some 50 MB and as much again in corners for every time that the nine tiles were built.
// Here each material and each shape has one listener, which holds them weakly; what is left of one that is gone is taken out of its list.
// (The programs and the numbers go by weak tables of three.js's own.)
export function loosen(renderer,{Ref=globalThis.WeakRef,Registry=globalThis.FinalizationRegistry}={}){
  const objects=renderer._objects,make=objects.createRenderObject,hubs=new WeakMap(),stats={made:0,ended:0,gone:0}
  if(!Ref||!Registry)return stats
  const gone=new Registry(({ref,lists})=>{stats.gone++;for(const l of lists)l.delete(ref)})
  // of: a material or a shape; call: what each of its own is told at its end.
  function listOf(of,call){
    let list=hubs.get(of)
    if(!list){hubs.set(of,list=new Set());const l=list;of.addEventListener('dispose',()=>{for(const ref of [...l])ref.deref()?.[call]()})}
    return list
  }
  objects.createRenderObject=function(...of){
    const o=make.apply(this,of),{material,geometry}=o,ref=new Ref(o),lists=[listOf(material,'onMaterialDispose'),listOf(geometry,'onGeometryDispose')],end=o.onDispose
    material.removeEventListener('dispose',o.onMaterialDispose);geometry.removeEventListener('dispose',o.onGeometryDispose)
    for(const l of lists)l.add(ref)
    gone.register(o,{ref,lists},ref)
    o.onDispose=()=>{for(const l of lists)l.delete(ref);gone.unregister(ref);stats.ended++;end()}
    stats.made++
    return o
  }
  return stats
}
