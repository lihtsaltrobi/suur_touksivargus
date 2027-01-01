// B2378: Hiiumaa's places laid into the tiles (hiiu-place.js: where; hiiu-things.js: the small things). What a tile has of them is one mesh of the shared painted material.
import {group,sign} from './art.js'
import {floors} from './clearings.js'
import {late} from './build-steps.js'
import {now} from './season.js'
import {post,slab} from './props-rules.js'
import {grove} from './grove.js'
import {meshOf} from './vabaohu-art.js'
import {stand} from './hike-art.js'
import * as F from './old-farm-kit.js'
import * as P from './hiiu-place.js'
import * as X from './hiiu-cross-rules.js'
import {cross,heap} from './hiiu-things.js'

const parts=[]
// A part of the island: its bounds [x0, z0, x1, z1] and what it puts on a tile.
const part=(box,build)=>parts.push({box,build})
floors.push(function*(t){
  const mine=parts.filter(({box:[a,b,c,d]})=>a<t.x+150&&c>t.x-150&&b<t.z+150&&d>t.z-150),boards=P.boards.filter(b=>P.owns(t,b.x,b.z));if(!mine.length&&!boards.length)return
  const s=new F.Sheet(),snow=now.season==='winter'
  for(const q of mine){yield* q.build(t,s,snow);if(late())yield}
  for(const b of boards){
    const y=t.height(b.x,b.z);s.frame(b.x,y,b.z,b.a);stand(s,snow);sign(group(t.g,b.x,y,b.z,b.a),b.title,0,1.235,-.125,1,.085,'#3c5a3e','#ffffff').rotation.x=-.58
    t.props.push(slab(b.x,b.z,1,.2,y+1.3,b.a));t.keep.push([b.x,b.z,1.5])
  }
  if(s.at.length)yield* meshOf(s,t.g,'Hiiumaa')
})
// ---- Ristimägi: hundreds of crosses under tall pines. Those as high as a man's chest stop one, the twigs give way.
part([-119330,47150,-119200,47215],function*(t,s,snow){
  const y=(x,z)=>t.height(x,z)
  for(let x=X.hill.x-44;x<X.hill.x+46;x+=9)for(const d of [-7,0,7])t.keep.push([x,X.hill.z+(x-X.hill.x)*.13+d,7])
  let n=0;for(const [x,z,a,h,lean,look] of X.old)if(P.owns(t,x,z)){cross(s,x,y(x,z),z,a,h,lean,look,snow);if(h>.85)t.props.push(post(x,z,.09,y(x,z)+h));if(++n%40===0&&late())yield}
  for(const [x,z,wood] of X.heaps)if(P.owns(t,x,z))heap(s,x,y(x,z),z,wood,snow)
  const wood=X.pines.filter(([x,z])=>P.owns(t,x,z));if(wood.length)grove(t.g,wood,y,(x,z,top)=>t.props.push(post(x,z,.28,top)))
})
