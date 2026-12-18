// B1322: how much of a sound at (x,z) the player hears past the houses in between (hush-rules.js). Each sound
// asks with its own key; the answer is kept for a quarter of a second, or until the player or the sound moves on,
// so a dozen sounds cost a few hundred box checks a second. Rooms and games have no houses in between.
import {walls,damp} from './hush-rules.js'
import {p,town} from './game.js'

const kept=new Map(),open=damp(0)
// The houses of the tiles the segment from the player to (x,z) can pass through.
function houses(x,z){
  const out=[],minX=Math.min(p.x,x),maxX=Math.max(p.x,x),minZ=Math.min(p.z,z),maxZ=Math.max(p.z,z)
  for(const t of town.tiles?.values?.()||[]){
    if(t.x+170<minX||t.x-170>maxX||t.z+170<minZ||t.z-170>maxZ)continue
    for(const s of t.solids||[])if(s.line&&!(s.maxX<minX||s.minX>maxX||s.maxZ<minZ||s.minZ>maxZ))out.push(s)
  }
  return out
}
export function heard(key,x,z,now=performance.now()/1000){
  if(p.room!=='city')return open
  const k=kept.get(key)
  if(k&&now-k.at<.25&&Math.abs(k.px-p.x)+Math.abs(k.pz-p.z)<1.5&&Math.abs(k.x-x)+Math.abs(k.z-z)<1.5)return k.damp
  const d=damp(walls(houses(x,z),p.x,p.z,x,z))
  kept.set(key,{at:now,px:p.x,pz:p.z,x,z,damp:d})
  if(kept.size>200)for(const [id,o] of kept)if(now-o.at>5)kept.delete(id)
  return d
}
