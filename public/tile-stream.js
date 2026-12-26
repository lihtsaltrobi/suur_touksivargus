import {layer as fetched} from './tile-pool.js'
import {groundLook} from './ground-paint-rules.js'
// B1353: each visit owns its requests, timers and decoded image. Leaving
// cancels the visit even if the same coordinates are loaded again immediately.
// B1493: t.layers lists what the tile asks for and t.arrived what is in (came, failed or empty), for the loading
// screen (loading-rules.js).
// B1714: the aerial photo only when the ground shows it (photo: localStorage.groundPhoto, ground-paint-rules.js); the
// ground is painted from the land cover instead.
// B1982: a tile is first built once its map (the tile layer: streets, rails, trees) is in. Built from the elevation alone it
// stood without a single street until the map came, and was then built all over again. Longer than MAP ms it is not
// waited for: the ground comes first then, and the streets as soon as they are here. A map that failed is asked for again
// after each of AGAIN ms, the last one for as long as the tile is there.
export const MAP=8000
export const AGAIN=[1000,5000,15000,30000]
export function streamTile(t,i,j,oldTown,paint,preview,photo=groundLook.photo){
  const {signal}=t.controller
  t.layers=['tile','terrain','cover','water',...photo?['photo']:[],'streets','houses',...oldTown?['oldtown']:[]];t.arrived=new Set()
  let again=0,asked=0,ground=false,mapped=false,failed=0,retry
  const settle=()=>{
    clearTimeout(timeout);clearTimeout(last)
    if(!signal.aborted&&!t.ready)t.ready=t.dirty=true
  }
  const open=()=>{if(ground&&mapped)settle()}
  async function request(layer){
    if(signal.aborted)return
    try{
      let d
      if(preview?.[layer]&&!again)d=await preview[layer]
      if(d===null)return
      if(d===undefined&&!signal.aborted){
        // B1670: the data layers come parsed (and their streets joined) from a tile worker (tile-pool.js).
        if(layer==='photo'){
          const r=await fetch('/'+layer+'/'+i+'/'+j,{signal})
          if(!r.ok||signal.aborted)return
          d=await createImageBitmap(await r.blob(),{imageOrientation:'flipY'})
        }else{
          const r=await fetched(layer,i,j,signal)
          if(!r.ok&&layer==='tile')throw Error('status '+r.status)
          if(!r.ok||signal.aborted)return
          d=r.data
        }
      }
      // Aborting a fetch cannot stop an image decode already in progress.
      if(signal.aborted){if(layer==='photo')d.close();return}
      if(layer==='photo'){t.img=d;if(!t.dirty)paint(t);return}
      if(layer==='streets'&&!d.ways?.length&&!d.blocks?.length)return
      if(layer==='houses'&&!d.length){t.lod=true;return}
      // B1743: its levels are still being worked out: once more in a while.
      if(layer==='water'&&d?.late){if(again<3)setTimeout(request,6000*++again,'water');if(asked++)return} // the same as the first time: no rebuild
      if(layer==='water'&&!d?.ponds?.length&&!d?.bed?.length)return // B1491: a dry tile or a city's own water: no rebuild
      t.pending[layer]=d
      if(layer==='tile')mapped=true
      if(t.ready)t.dirty=true
    }catch(e){
      if(!signal.aborted)console.warn(layer,e.message)
    }finally{
      if(!signal.aborted){
        if(layer==='tile'&&!mapped)retry=setTimeout(request,AGAIN[Math.min(failed++,AGAIN.length-1)],'tile')
        if(layer!=='tile'||mapped||failed>1)t.arrived.add(layer) // the loading screen does not wait for a map that failed twice
        if(layer==='terrain')ground=true
        open()
      }
    }
  }
  // Start every local tile before the slower layers. Give elevation up to
  // 1.5 s so the first view does not jump from a flat ground to the hillside.
  const timeout=setTimeout(()=>{ground=true;open()},1500),last=setTimeout(settle,MAP)
  queueMicrotask(()=>{request('tile');if(preview)request('terrain')})
  const details=setTimeout(()=>{
    if(!preview)request('terrain')
    request('cover');request('water');if(photo)request('photo');request('streets') // cover: B1401 land cover, water: B1491
    if(oldTown)request('oldtown')
  },60)
  const houses=setTimeout(()=>request('houses'),350)
  signal.addEventListener('abort',()=>{
    for(const k of [timeout,last,retry,details,houses])clearTimeout(k)
    preview?.controller.abort()
    t.img?.close()
  },{once:true})
}
