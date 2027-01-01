// B2378: Kärdla laid into the tiles: each tile puts all of its own houses and things (kardla-houses.js) into one mesh of the shared painted material; the windows
// that are lit in the evening, lamps and signs go with the tile's own lit boxes and signs.
import {group,sign,lit} from './art.js'
import {flag} from './cloth-flags.js' // B2386
import {floors} from './clearings.js'
import {late} from './build-steps.js'
import {solid} from './shapes.js'
import {now} from './season.js'
import {LAMP,ROOM} from './lit-rules.js'
import {meshOf} from './vabaohu-art.js'
import {GLASS} from './town-kit.js'
import * as F from './old-farm-kit.js'
import {inside} from './shapes.js'
import {inBay} from './sea.js'
import * as P from './kardla-place.js'
import * as H from './kardla-houses.js'
import * as C from './kardla-town.js'
import * as S from './kardla-shore.js'
import {slab,post} from './props-rules.js'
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
// Which windows are lit: the same ones on every visit.
const bright=(x,z)=>{const v=Math.sin(x*12.9898+z*78.233)*43758.5453;return v-Math.floor(v)<.34}
floors.push(function*(t){
  const mine=P.near(t);if(!mine)return
  for(const [x,z,r] of P.clear)if(Math.abs(x-t.x)<150+r&&Math.abs(z-t.z)<150+r)t.keep.push([x,z,r])
  const s=new F.Sheet(),snow=now.season==='winter'
  for(const h of mine){
    // Its floor lies on the highest ground round its walls, its foot reaches down to the lowest.
    const feet=h.parts.flatMap(([a,b,c,d])=>[[a,c],[b,c],[b,d],[a,d],[(a+b)/2,c],[(a+b)/2,d]]).map(([u,v])=>{const q=P.at(h,u,v);return t.height(q.x,q.z)});if(!feet.length)feet.push(t.height(h.x,h.z))
    const up=Math.max(...feet),base=up-Math.min(...feet)+.5
    const g=group(t.g,h.x,up,h.z,h.a),panes=s.panes=[],stops=s.stops=[]
    const env={base,snow,flag:o=>flag({on:g,...o}),g:(u,v)=>{const q=P.at(h,u,v);return t.height(q.x,q.z)-up},lamp:(u,y,v,W,H,D,c=0xffdca6)=>lit(g,c,LAMP,u,y,v,W,H,D),
      sign:(text,u,y,v,w,high,bg,fg,turn=0)=>{sign(g,text,u,y,v,w,high,bg,fg).rotation.y=turn}}
    s.frame(h.x,up,h.z,h.a);if(h.mole)S.mole(...h.mole)(s,env);else draw[h.id](s,env)
    if(late())yield
    for(const [q,w,high,a,open] of panes){const o=P.at(h,q[0],q[2]);if(open||bright(o.x,o.z+q[1]))lit(g,GLASS,ROOM,...q,w,high,.02).rotation.y=a}
    for(const [a,b,c,d,top] of h.parts){const q=P.at(h,(a+b)/2,(c+d)/2);t.solids.push(Object.assign(solid(q.x,q.z,b-a,d-c,up+top,h.a),{free:true}))}
    for(const [a,b,c,d,top] of h.thin||[])stops.push([(a+b)/2,(c+d)/2,b-a,d-c,env.g((a+b)/2,(c+d)/2)+top,0])
    for(const [u,v,w,d,top,a] of stops){const q=P.at(h,u,v);t.props.push(slab(q.x,q.z,w,d,up+top,h.a+a))}
    // The stage is a step, a step and a floor; under the roof of the waiting porch no rain falls.
    for(const [r,top] of h.deck||[])for(let i=0;i<7;i++){const v=r*((i+.5)*2/7-1),q=P.at(h,0,v);t.props.push(slab(q.x,q.z,2*Math.sqrt(r*r-v*v),r*2/7,up+top,h.a))}
    if(h.roof){const [a,b,c,d,top]=h.roof,q=P.at(h,(a+b)/2,(c+d)/2);(t.covers??=[]).push(solid(q.x,q.z,b-a,d-c,up+top,h.a))}
    if(late())yield
  }
  if(mine.some(h=>h.id==='kaldapark'||h.id==='kraana'))yield* quay(t,s,snow)
  const wood=P.trees.filter(([x,z])=>P.owns(t,x,z));if(wood.length)grove(t.g,wood,(x,z)=>t.height(x,z),(x,z,top)=>t.props.push(post(x,z,.35,top)))
  yield
  if(s.at.length)yield* meshOf(s,t.g,'Kärdla')
})
