// B1354: guess which side of the 3 x 3 area a fast player will cross
// next. Only fetch the central new tile on that side. The live map,
// traffic and collision bounds still change at exactly the old border.
export function ahead(x,z,vx,vz){
  const speed=Math.hypot(vx,vz)
  if(speed<10||speed>100)return
  const i=Math.round(x/300),j=Math.round(z/300)
  const toEdge=(p,k,v)=>v?(k*300+Math.sign(v)*150-p)/v:Infinity
  const tx=toEdge(x,i,vx),tz=toEdge(z,j,vz)
  // Cap the lookahead at 90 m even if a slow frame exaggerated the speed.
  if(Math.min(tx,tz)>Math.min(2,90/speed))return
  return tx<=tz?[i+2*Math.sign(vx),j]:[i,j+2*Math.sign(vz)]
}

export function previewTiles(){
  let last,next
  function follow(x,z,now){
    if(last&&now-last.now<120)return
    const dt=last?(now-last.now)/1000:0
    const vx=dt?(x-last.x)/dt:0,vz=dt?(z-last.z)/dt:0
    const target=dt<.6&&ahead(x,z,vx,vz)
    last={x,z,now}
    if(next){
      if(target&&next.i===target[0]&&next.j===target[1]){next.seen=now;return}
      // Frame jitter near the two-second threshold can briefly hide the
      // prediction. Keep it while still approaching, never on a reversal.
      if(!target&&now-next.seen<3000&&next.dx*vx+next.dz*vz>0&&Math.hypot(vx,vz)<100)return
      next.controller.abort();next=null
    }
    if(!target)return
    const [i,j]=target,controller=new AbortController()
    // A failed preview is retried by the regular loader if actually needed.
    const read=async layer=>{
      try{
        const r=await fetch('/'+layer+'/'+i+'/'+j,{signal:controller.signal,priority:'low'})
        if(r.ok)return await r.json()
        if(r.status===404&&layer==='terrain')return null // no height grid for this tile
      }catch{} // cancelled on a turn or a transient network failure
    }
    next={i,j,seen:now,dx:i-Math.round(x/300),dz:j-Math.round(z/300),controller,tile:read('tile'),terrain:read('terrain')}
  }
  function take(i,j){
    if(next&&next.i===i&&next.j===j){
      const found=next;next=null
      return found
    }
  }
  return {follow,take}
}
