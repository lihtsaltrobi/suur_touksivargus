// B2378: Kärdla laid into the tiles: each tile puts all of its own houses and things (kardla-houses.js) into one mesh of the shared painted material; the windows
// that are lit in the evening, lamps and signs go with the tile's own lit boxes and signs.
import {floors} from './clearings.js'
import {late} from './build-steps.js'
import {now} from './season.js'
import {meshOf} from './vabaohu-art.js'
import * as F from './old-farm-kit.js'
import {inside} from './shapes.js'
import {inBay} from './sea.js'
import * as P from './kardla-place.js'
import * as H from './kardla-houses.js'
import * as C from './kardla-town.js'
import * as S from './kardla-shore.js'
import {post} from './props-rules.js'
import {layHouse} from './lot-art.js'
import {grove} from './grove.js'

const draw={...H,...C,...S}
// The harbour's quay: slabs of three metres that go on down under the water for two slabs, or the sand of the shore would show between their corners and the waterline.
function* quay(t,s,snow){
  const line=P.apron,step=3,y=(x,z)=>t.height(x,z)+.045,wet=(x,z)=>inBay(t,x,z),known=new Map(),dry=(x,z)=>{const k=x*1e5+z;let d=known.get(k);if(d===undefined)known.set(k,d=inside({line},x,z,0)&&!wet(x,z));return d},paved=(x,z)=>{if(!wet(x,z))return dry(x,z);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(dry(x+a*step,z+b*step))return true;return false};s.frame(0,0,0,0)
  for(let x=-113400;x<-113223;x+=step)for(let z=47286;z<47502;z+=step){
    const u=x+step/2,v=z+step/2;if(late())yield;if(!P.owns(t,u,v)||!paved(u,v))continue
    const q=[[x,z+step],[x+step,z+step],[x+step,z],[x,z]].map(([a,b])=>[a,y(a,b),b]);s.quad(...q,snow?0xe3e7eb:0x8b8983,.95+.07*s.r())
    for(const [i,a,b] of [[0,0,step],[1,step,0],[2,0,-step],[3,-step,0]])if(wet(u+a,v+b)&&!paved(u+a,v+b)){const e=q[i],f=q[(i+1)%4];s.quad([e[0],e[1]-1.2,e[2]],[f[0],f[1]-1.2,f[2]],f,e,0x86847e)}
  }
}
floors.push(function*(t){
  const mine=P.near(t);if(!mine)return
  for(const [x,z,r] of P.clear)if(Math.abs(x-t.x)<150+r&&Math.abs(z-t.z)<150+r)t.keep.push([x,z,r])
  const s=new F.Sheet(),snow=now.season==='winter'
  for(const h of mine)yield* layHouse(t,s,h,h.mole?S.mole(...h.mole):draw[h.id],snow)
  if(mine.some(h=>h.id==='kaldapark'||h.id==='kraana'))yield* quay(t,s,snow)
  const wood=P.trees.filter(([x,z])=>P.owns(t,x,z));if(wood.length)grove(t.g,wood,(x,z)=>t.height(x,z),(x,z,top)=>t.props.push(post(x,z,.35,top)))
  yield
  if(s.at.length)yield* meshOf(s,t.g,'Kärdla')
})
