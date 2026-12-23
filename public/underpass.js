// B1751: a street under a house (underpass-rules.js has the rules and the shapes): what city.js needs to build such a
// house, the lamps in its ceiling, and the garage door where a street stops at a wall.
import {solid} from './roadway.js'
import {LAMP} from './lit-rules.js'
import {PASS,lining,open,pointAt} from './underpass-rules.js'

// For facades.js and the collisions: the house's gaps, the height of its ceiling, whether x, z lies in the opening,
// and the pillars as shapes.js solid() takes them. y the house's base, ground(x,z) the street's height.
export function underneath(tile,line,y,ground){
  const gaps=tile.under?.over.get(line)
  if(!gaps)return null
  // From the highest point of the street under the house, so a slope keeps its room; never lower than the walls allow.
  let street=-Infinity
  for(const g of gaps)for(const [x,z] of g.line)street=Math.max(street,ground(x,z))
  const high=Math.min(...gaps.map(g=>g.high)),top=Math.max(y+PASS.least,Math.min(street,y)+high)
  const {pillars}=lining({line},gaps),w=PASS.pillar.w
  return {gaps,top,at:(x,z)=>open(gaps,x,z,.1),
    pillars:pillars.map(([x,z,dx,dz])=>[x,z,w,w,top,Math.atan2(-dz,dx)])}
}
// A lamp every 8 m in the ceiling of a tile's passages, as boxes of the facades' kits (no draw call of their own), with
// the street lamps' pool of light under it after dark (lamps, a tile's list; night.js).
export function ceilingLamps(kits,lamps,line,under,within){
  for(const {line:l} of under.gaps){
    const at=[0];for(let k=1;k<l.length;k++)at.push(at[k-1]+Math.hypot(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1]))
    const n=Math.floor(at.at(-1)/8)
    for(let k=0;k<n;k++){
      const [x,z,dx,dz]=pointAt(l,at,(k+.5)*at.at(-1)/n)
      if(!within(line,x,z))continue
      lamps?.push([x,under.top-.12,z])
      kits.solid([x,under.top-.06,z],[dx,0,dz],[0,1,0],[-dz,0,dx],1.5,.1,.28,'#fff0cf',{lit:LAMP})
    }
  }
}
const DOOR={high:2.7,wide:3.6,frame:.16}
// The garage doors of a house: where a street that stops inside goes through its wall. {top, at, draw(kits)} or null.
export function garage(tile,line,y){
  const list=[]
  for(const r of tile.under?.ends||[]){
    if(!r.houses.some(b=>b.line===line)||tile.under.over.has(line))continue
    // Its ends that lead outside, each on the nearest wall; none where it goes on into the next house.
    for(const p of [r.inner[0]?null:r.line[0],r.inner[1]?null:r.line.at(-1)]){
      if(!p)continue
      let best=.7,at=null
      for(let k=1;k<line.length;k++){
        const [a,b]=[line[k-1],line[k]],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)
        if(l<1)continue
        const u=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/l/l)),x=a[0]+dx*u,z=a[1]+dz*u,d=Math.hypot(x-p[0],z-p[1])
        if(d<best){best=d;at={x,z,l,u,a,n:[dz/l,-dx/l],dx,dz}}
      }
      if(!at)continue
      // As wide as the wall allows and clear of its corners, facing out.
      const {l,u,a,n,dx,dz}=at,w=Math.min(DOOR.wide,r.way.width-.4,l-.5),v=Math.max((w/2+.2)/l,Math.min(1-(w/2+.2)/l,u)),x=a[0]+dx*v,z=a[1]+dz*v
      if(w<2)continue
      if(solid({line},x+n[0]*.3,z+n[1]*.3)){n[0]=-n[0];n[1]=-n[1]}
      if(!list.some(q=>Math.hypot(q.x-x,q.z-z)<DOOR.wide+.6))list.push({x,z,n,w})
    }
  }
  if(!list.length)return null
  return {top:y+DOOR.high+DOOR.frame,at:(x,z)=>list.some(q=>Math.hypot(q.x-x,q.z-z)<q.w/2+.4),
    draw(kits){
      kits.clear(null)
      for(const {x,z,n,w} of list){
        const o={first:true,low:true}
        kits.slab(x,y+(DOOR.high+DOOR.frame)/2,z,n,w+2*DOOR.frame,DOOR.high+DOOR.frame,.06,'#8b8f93',o)
        for(let k=0;k<5;k++)kits.slab(x,y+(k+.5)*DOOR.high/5,z,n,w,DOOR.high/5-.03,.1,'#d5d7d4',o)
      }
    }}
}
