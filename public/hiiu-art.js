// B2378: Hiiumaa's places laid into the tiles (hiiu-place.js: where; hiiu-things.js: the small things). What a tile has of them is one mesh of the shared painted material.
import {group,sign,lit} from './art.js'
import {LAMP} from './lit-rules.js'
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
import {waterbed} from './sea.js'
import {waysBy} from './squares-rules.js'
import {nearer} from './shapes.js'
import {layHouse} from './lot-art.js'
import * as S from './hiiu-spit.js'
import * as Houses from './hiiu-houses.js'
import * as Yards from './hiiu-yards.js'
import * as Shore from './hiiu-shore.js'
import {mapSheet} from './hiiu-map.js'
import {high} from './hiiu-map-rules.js'

const draw={...Houses,...Yards,...Shore},parts=[]
// Whether a thing r metres round stands on a road, a street or a mapped path.
const onWay=(t,x,z,r)=>waysBy(t.ways||[],x,z).some(w=>nearer(w.line,x,z,w.width/2+r))
// A part of the island: its bounds [x0, z0, x1, z1] and what it puts on a tile.
const part=(box,build)=>parts.push({box,build})
floors.push(function*(t){
  const mine=parts.filter(({box:[a,b,c,d]})=>a<t.x+150&&c>t.x-150&&b<t.z+150&&d>t.z-150),boards=P.boards.filter(b=>P.owns(t,b.x,b.z)),homes=P.near(t)||[]
  for(const [x,z,r] of P.clear)if(Math.abs(x-t.x)<150+r&&Math.abs(z-t.z)<150+r)t.keep.push([x,z,r])
  if(!mine.length&&!boards.length&&!homes.length)return
  const s=new F.Sheet(),snow=now.season==='winter'
  for(const h of homes)yield* layHouse(t,s,h,draw[h.draw||h.id],snow)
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
  let n=0;for(const [x,z,a,h,lean,look] of X.old)if(P.owns(t,x,z)&&!onWay(t,x,z,.3)){cross(s,x,y(x,z),z,a,h,lean,look,snow);if(h>.85)t.props.push(post(x,z,.09,y(x,z)+h));if(++n%40===0&&late())yield}
  for(const [x,z,wood] of X.heaps)if(P.owns(t,x,z))heap(s,x,y(x,z),z,wood,snow)
  const wood=X.pines.filter(([x,z])=>P.owns(t,x,z));if(wood.length)grove(t.g,wood,y,(x,z,top)=>t.props.push(post(x,z,.28,top)))
})
// ---- Sääretirp: what grows and lies on the spit.
const xs=S.trail.points.map(q=>q[0]),zs=S.trail.points.map(q=>q[1])
part([Math.min(...xs)-60,Math.min(...zs)-60,Math.max(...xs)+60,Math.max(...zs)+60],function*(t,s,snow){
  const y=(x,z)=>t.height(x,z),on=([x,z])=>P.owns(t,x,z),dry=(x,z)=>!waterbed(t,x,z);let n=0;for(const [x,z,r] of S.treeless)if(Math.abs(x-t.x)<150+r&&Math.abs(z-t.z)<150+r)t.keep.push([x,z,r])
  for(const q of S.junipers)if(on(q)&&dry(q[0],q[1])&&!onWay(t,q[0],q[1],q[3]+.5)){const [x,z,h,w]=q;S.juniper(s,x,y(x,z),z,h,w,snow);if(h>1)t.props.push(post(x,z,Math.min(.6,w*.55),y(x,z)+h*.8));if(++n%25===0&&late())yield}
  for(const q of S.rocks)if(on(q)&&!onWay(t,q[0],q[1],q[2]/2+.4)){const [x,z,w]=q;S.rock(s,x,y(x,z),z,w,snow);if(w>.7)t.props.push(post(x,z,w*.4,y(x,z)+w*.5));if(++n%25===0&&late())yield}
  if(!snow)for(const [x,z,w] of S.pebbles)if(P.owns(t,x,z)&&dry(x,z)){S.pebble(s,x,y(x,z),z,w);if(++n%60===0&&late())yield}
  for(const [x,z,h] of S.grass)if(P.owns(t,x,z)&&dry(x,z)){S.tuft(s,x,y(x,z),z,h);if(++n%60===0&&late())yield}
  const c=S.cairn;if(P.owns(t,c.x,c.z)){S.pile(s,c.x,y(c.x,c.z),c.z,c,snow);t.props.push(post(c.x,c.z,c.r*.8,y(c.x,c.z)+c.h))}
})
// ---- The pasture of Kassari.
part([-109922,72760,-109758,72962],function*(t,s,snow){
  const y=(x,z)=>t.height(x,z);let n=0;for(const [x,z,r] of S.pasture)if(Math.abs(x-t.x)<150+r&&Math.abs(z-t.z)<150+r)t.keep.push([x,z,r])
  for(const [x,z,h,w] of S.pastured)if(P.owns(t,x,z)&&!onWay(t,x,z,w+.5)){S.juniper(s,x,y(x,z),z,h,w,snow);if(h>1)t.props.push(post(x,z,Math.min(.6,w*.55),y(x,z)+h*.8));if(++n%25===0&&late())yield}
})
// ---- The map at Heltermaa: a board on two posts under a small roof.
part([P.plan.x-2,P.plan.z-2,P.plan.x+2,P.plan.z+2],function*(t,s,snow){
  const q=P.plan;if(!P.owns(t,q.x,q.z))return
  const y=t.height(q.x,q.z),h=q.w*high,m=.75+h/2;s.frame(q.x,y,q.z,q.a)
  for(const e of [-1,1])s.box(0x6b5138,e*(q.w/2+.12),(h+1.15)/2-.2,0,.16,h+1.55,.16)
  s.box(0x4f5a3c,0,m,-.02,q.w+.1,h+.1,.06);for(const e of [-1,1])s.box(0x6b5138,0,m+e*(h/2+.05),.02,q.w+.1,.09,.1)
  const top=h+1.05;for(const e of [-1,1])s.quad(...(e>0?[[-q.w/2-.4,top,.5],[q.w/2+.4,top,.5],[q.w/2+.4,top+.32,0],[-q.w/2-.4,top+.32,0]]:[[q.w/2+.4,top,-.5],[-q.w/2-.4,top,-.5],[-q.w/2-.4,top+.32,0],[q.w/2+.4,top+.32,0]]),snow?0xf2f5f8:0x8f8674,1)
  s.quad([-q.w/2-.4,top-.02,-.5],[q.w/2+.4,top-.02,-.5],[q.w/2+.4,top-.02,.5],[-q.w/2-.4,top-.02,.5],0x5b4a36,.8)
  const g=group(t.g,q.x,y,q.z,q.a);mapSheet(g,q.w).position.set(0,m,.022);lit(g,0xffe2b0,LAMP,0,top-.1,.42,q.w*.7,.05,.06)
  t.props.push(slab(q.x,q.z,q.w+.4,.3,y+top,q.a));t.keep.push([q.x,q.z,4.5])
})
// ---- The avenue of Suuremõisa.
part([-102560,62800,-102230,62945],function*(t){
  for(const [x,z] of P.avenue)if(Math.abs(x-t.x)<155&&Math.abs(z-t.z)<155)t.keep.push([x,z,3.6])
  const wood=P.avenue.filter(([x,z])=>P.owns(t,x,z)&&!onWay(t,x,z,.9));if(wood.length)grove(t.g,wood,(x,z)=>t.height(x,z),(x,z,top)=>t.props.push(post(x,z,.45,top)))
})
