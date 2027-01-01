// B2378: lays houses modelled by hand (place-lots.js) into a tile: each is drawn by its own function into the tile's one Sheet; the windows that are lit in the
// evening, lamps and signs go with the tile's own lit boxes and signs, what stops one with its solids.
import {flag} from './cloth-flags.js' // B2386
import {group,sign,lit} from './art.js'
import {late} from './build-steps.js'
import {solid} from './shapes.js'
import {LAMP,ROOM} from './lit-rules.js'
import {GLASS} from './town-kit.js'
import {slab} from './props-rules.js'
import {at} from './place-lots.js'

// Which windows are lit: the same ones on every visit.
const bright=(x,z)=>{const v=Math.sin(x*12.9898+z*78.233)*43758.5453;return v-Math.floor(v)<.34}
export function* layHouse(t,s,h,draw,snow){
  // Its floor lies on the highest ground round its walls, its foot reaches down to the lowest.
  const feet=h.parts.flatMap(([a,b,c,d])=>[[a,c],[b,c],[b,d],[a,d],[(a+b)/2,c],[(a+b)/2,d]]).map(([u,v])=>{const q=at(h,u,v);return t.height(q.x,q.z)});if(!feet.length)feet.push(t.height(h.x,h.z))
  const up=Math.max(...feet),base=up-Math.min(...feet)+.5
  const g=group(t.g,h.x,up,h.z,h.a),panes=s.panes=[],stops=s.stops=[]
  const env={base,snow,flag:o=>flag({on:t.g,from:g,...o}),g:(u,v)=>{const q=at(h,u,v);return t.height(q.x,q.z)-up},lamp:(u,y,v,W,H,D,c=0xffdca6)=>lit(g,c,LAMP,u,y,v,W,H,D),
    sign:(text,u,y,v,w,high,bg,fg,turn=0)=>{sign(g,text,u,y,v,w,high,bg,fg).rotation.y=turn}}
  s.frame(h.x,up,h.z,h.a);draw(s,env)
  if(late())yield
  for(const [q,w,high,a,open] of panes){const o=at(h,q[0],q[2]);if(open||bright(o.x,o.z+q[1]))lit(g,GLASS,ROOM,...q,w,high,.02).rotation.y=a}
  for(const [a,b,c,d,top] of h.parts){const q=at(h,(a+b)/2,(c+d)/2);t.solids.push(Object.assign(solid(q.x,q.z,b-a,d-c,up+top,h.a),{free:true}))}
  for(const [a,b,c,d,top] of h.thin||[])stops.push([(a+b)/2,(c+d)/2,b-a,d-c,env.g((a+b)/2,(c+d)/2)+top,0])
  for(const [u,v,w,d,top,a] of stops){const q=at(h,u,v);t.props.push(slab(q.x,q.z,w,d,up+top,h.a+a))}
  // A stage is a step, a step and a floor; under a porch's roof no rain falls.
  for(const [r,top] of h.deck||[])for(let i=0;i<7;i++){const v=r*((i+.5)*2/7-1),q=at(h,0,v);t.props.push(slab(q.x,q.z,2*Math.sqrt(r*r-v*v),r*2/7,up+top,h.a))}
  if(h.roof){const [a,b,c,d,top]=h.roof,q=at(h,(a+b)/2,(c+d)/2);(t.covers??=[]).push(solid(q.x,q.z,b-a,d-c,up+top,h.a))}
  if(late())yield
}
