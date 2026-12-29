// B2089: where people and things stand in a home that is let or shown: free floor for whoever has come to see it, for the tenant and the repair
// bucket, and a place for the tenant's own thing and pet among the owner's furniture. Pure: any home of plugins/maakler/rules.js, furnished in any way.
import {plan,byId,roomOf} from './plugins/maakler/rules.js'
import {jobs,pets} from './rent-lines.js'
import {catalog,bounds,snap,canPlace} from './plugins/home/layout.js'

// Up to n places with free floor round them, apart from each other, the best first: in the rooms, before the door but not in it, and
// rather to the right, where one who comes in does not hide them with their own back.
export function spots(l,items,n,apart=1.15){
  const q=plan(l),W=l.w/2,D=l.d/2,out=[],all=[],boxes=items.filter(o=>catalog[o.t]&&catalog[o.t].at==='floor'&&!catalog[o.t].flat).map(o=>({x:o.x,z:o.z,...bounds(o)})),off=q.zones.filter(z=>z.kind==='terrass'||z.kind==='saun')
  const far=(b,x,z)=>Math.hypot(Math.max(0,Math.abs(x-b.x)-(b.w||.12)/2),Math.max(0,Math.abs(z-b.z)-(b.d||.12)/2))
  for(let x=-W+.5;x<=W-.5;x+=.25)for(let z=-D+.5;z<=D-.5;z+=.25){
    if(Math.hypot(x,z-D)<1.3||off.some(o=>Math.abs(x-o.x)<=o.w/2+.2&&Math.abs(z-o.z)<=o.d/2+.2))continue
    const room=Math.min(.7,...q.walls.map(b=>far(b,x,z)),...boxes.map(b=>far(b,x,z)));if(room<.28)continue
    // In sight of the door: no inner wall between.
    const hid=q.walls.some(b=>{for(let k=1;k<12;k++)if(far(b,x*k/12,D-1+(z-D+1)*k/12)<.05)return true;return false})
    all.push({x,z,score:room*3-Math.abs(Math.hypot(x,z-D+1.5)-2.4)-(hid?3:0)-(z>D-1.7?1.6:0)+(x>.7&&x<2&&z<D-2.2?.9:Math.abs(x)<.6?-.6:0)})
  }
  all.sort((a,b)=>b.score-a.score)
  // In the smallest homes they stand closer.
  for(const by of [apart,apart*.65,apart*.45])for(const s of all){if(out.length>=n)break;if(out.every(o=>Math.hypot(o.x-s.x,o.z-s.z)>=by))out.push({x:s.x,z:s.z})}
  return out
}
// The home as the tenant lives in it: the owner's furniture with the tenant's thing, and their pet, where there is room.
export function lived(id,layout,tenant){
  const l=byId[id],rm=roomOf(l),items=[...layout.items],thing=jobs.find(j=>j[0]===tenant.job)?.[1]
  for(const t of [thing,tenant.pet&&pets[tenant.pet]?.[1]]){
    if(!t||!catalog[t])continue
    let best=null
    for(const s of spots(l,items,12,.5))for(let r=0;r<4&&!best;r++){const o=snap(t,r,s.x,s.z,rm);if(canPlace(o,items,rm)&&Math.hypot(o.x,o.z-l.d/2+1.5)>1)best=o}
    if(best)items.push(best)
  }
  return {...layout,items}
}
