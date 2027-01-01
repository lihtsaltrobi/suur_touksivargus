// B1354: guess which side of the 3 x 3 area a fast player will cross
// next. Only fetch the central new tile on that side. The live map,
// traffic and collision bounds still change at exactly the old border.
import {layer} from './tile-pool.js'
import {arrival} from './tile-build-rules.js'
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
    // A failed preview is retried by the regular loader if actually needed. B1837: by the tile workers like any other
    // tile: joined on the page instead, its streets held one frame of a drive for up to 40 ms.
    const read=async name=>{
      try{
        const r=await layer(name,i,j,controller.signal)
        if(r.ok)return r.data
        if(r.status===404&&name==='terrain')return null // no height grid for this tile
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
// B2422: on the open road a longer one, `long` seconds from `open` m/s on (from `slow` in town evenly more): what comes up there is seen from
// much further off. Never over a tile's length, so there are no more tiles at a time than there were at the most.
export const lead={seconds:4,most:290,slow:8,town:14,open:24,long:11}
export const leadSeconds=v=>lead.seconds+(lead.long-lead.seconds)*Math.min(1,Math.max(0,(v-lead.town)/(lead.open-lead.town)))
export function leadPoint(x,z,vx,vz,air=false){
  const speed=Math.hypot(vx,vz),{most}=air?sky:lead,seconds=air?sky.seconds:leadSeconds(speed)
  if(!(speed>=lead.slow)||speed>120)return null
  const d=Math.min(most,speed*seconds)/speed
  return [x+vx*d,z+vz*d]
}
// B1879: high up and fast (a plane, a helicopter) one sees the tiles 150 to 350 m ahead, not those below or behind. So the
// lead is longer (`seconds`, `most`), tiles whose middle lies more than `behind` metres behind are not asked for any more
// and one more than `gone` behind goes, which keeps about as many of them as a drive has. aim: the metres ahead round which
// the builder works (tile-build-rules.js choose()): a tile one will have flown over before it stands can wait. view:
// a tile whose middle is nearer is in sight. up: metres above the ground, was: whether it held before (it lets go a
// little lower and slower, so it does not flicker).
export const sky={up:40,fast:18,seconds:11,most:520,behind:150,gone:260,aim:260,view:450}
export const airborne=(speed,up,was=false)=>{const k=was?.7:1;return up>=sky.up*k&&speed>=sky.fast*k&&speed<=120}
export const passed=(t,x,z,vx,vz,r)=>(t.x-x)*vx+(t.z-z)*vz< -r*Math.hypot(vx,vz)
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
// B2154: which full tiles are wanted where the middle level (middle.js, which sets this) stands for the others. reach: metres to either side of the way
// (middle-rules.js fullReach), Infinity: the nine and the lead's, as without it. covered(x, z): whether it has the tile there. least: how many there must be
// before the city counts as ready.
export const full={reach:Infinity,covered:()=>false,get least(){return this.reach<0?0:this.reach<Infinity?1:9}}
// The seconds until one going vx, vz m/s straight on is within `reach` metres of tile t (0: is already), Infinity if that is not soon. The way counts for
// `seconds`, `most` metres of it at the most: time to fetch and build it. kept: for one that is here already, the metres more at which it stays, and `later` s
// with them, so that a turn or another speed does not throw it out: `keep` for a built one, `begun` for one that is not and would only cost work.
export const aloft={seconds:8,most:520,keep:100,begun:30,later:2}
export function comes(t,x,z,vx,vz,reach,kept=0){
  if(reach<0&&!kept)return Infinity
  const eta=arrival(t,x,z,vx,vz,reach+kept)
  return eta<=Math.min(aloft.seconds,aloft.most/Math.hypot(vx,vz))+(kept?aloft.later:0)?eta:Infinity
}
