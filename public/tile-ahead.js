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
// B1669: where the city is loaded round as well as round the player: a point ahead by the speed, lead seconds of
// travel and at most most metres, nothing below slow m/s. The 3 × 3 tiles round it are loaded and built early, so a
// fast drive meets built streets instead of houses popping up; the tiles round the player always stay.
export const lead={seconds:4,most:240,slow:8}
export function leadPoint(x,z,vx,vz){
  const speed=Math.hypot(vx,vz)
  if(!(speed>=lead.slow)||speed>120)return null
  const d=Math.min(lead.most,speed*lead.seconds)/speed
  return [x+vx*d,z+vz*d]
}
// The player's velocity from successive positions, eased so a slow frame or a stop does not swing the lead about.
export function velocity(){
  let last=null,vx=0,vz=0
  return (x,z,now)=>{
    if(last){
      const dt=(now-last.now)/1000
      if(dt>.05&&dt<1){const k=Math.min(1,dt*2);vx+=((x-last.x)/dt-vx)*k;vz+=((z-last.z)/dt-vz)*k;last={x,z,now}}
      else if(dt>=1){vx=vz=0;last={x,z,now}}
    }else last={x,z,now}
    return [vx,vz]
  }
}
