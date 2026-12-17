// B1353: each visit owns its requests, timers and decoded image. Leaving
// cancels the visit even if the same coordinates are loaded again immediately.
export function streamTile(t,i,j,oldTown,paint){
  const {signal}=t.controller
  const settle=()=>{
    clearTimeout(timeout)
    if(!signal.aborted)t.ready=t.dirty=true
  }
  async function request(layer){
    if(signal.aborted)return
    try{
      const r=await fetch('/'+layer+'/'+i+'/'+j,{signal})
      if(!r.ok||signal.aborted)return
      const d=layer==='photo'?await createImageBitmap(await r.blob(),{imageOrientation:'flipY'}):await r.json()
      // Aborting a fetch cannot stop an image decode already in progress.
      if(signal.aborted){if(layer==='photo')d.close();return}
      if(layer==='photo'){t.img=d;if(!t.dirty)paint(t);return}
      if(layer==='streets'&&!d.ways?.length&&!d.blocks?.length)return
      if(layer==='houses'&&!d.length){t.lod=true;return}
      t.pending[layer]=d
      if(t.ready)t.dirty=true
    }catch(e){
      if(!signal.aborted)console.warn(layer,e.message)
    }finally{
      if(layer==='terrain'&&!t.ready)settle()
    }
  }
  // Start every local tile before the slower layers. Give elevation up to
  // 1.5 s so the first view does not jump from a flat ground to the hillside.
  const timeout=setTimeout(settle,1500)
  queueMicrotask(()=>request('tile'))
  const details=setTimeout(()=>{
    request('terrain');request('photo');request('streets')
    if(oldTown)request('oldtown')
  },60)
  const houses=setTimeout(()=>request('houses'),350)
  signal.addEventListener('abort',()=>{
    clearTimeout(timeout);clearTimeout(details);clearTimeout(houses)
    t.img?.close()
  },{once:true})
}
