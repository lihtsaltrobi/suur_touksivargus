// B1467: the Patkuli stairs from Toompark up to the viewing platform, from the measured walk lines of the tile
// (server/patkuli.mjs): a limestone tread for every mapped step and an iron handrail on both sides. B1468: the
// passage under the house from the platform on to Rahukohtu is open, an arched gateway at each wall.
import {box} from './art.js'
import {terrain} from './streets.js'
import {late} from './build-steps.js'
import {along,treads,flights,crossings,reach} from './patkuli-rules.js'

const stone=0xa9a294,edge=0x8e877a,iron=0x2d3034,dark=0x15171a,plaster=0xd9d0bd,sett=0x7d7870
export function* patkuli(t){ // B1982: a flight at a time
  for(const g of t.grades||[]){if(late())yield;if(g.kind==='stair')continue;if(g.steps)yield* flight(t,g);else if(g.walk)landing(t,g)}
  for(const gate of t.gates||[]){if(late())yield;for(const b of t.solids)if(b.gaps?.some(q=>q.gate===gate))passage(t,gate,b)}
}
function* flight(t,g){
  // B1901: a deck with steps is a stair that stands free: no pier under every tread but a leg under its landings, and
  // each tile it lies in draws its own part.
  const {line,length,steps}=g,wide=g.width-.3,free=g.kind==='deck',here=p=>!free||Math.round(p.x/300)*300===t.x&&Math.round(p.z/300)*300===t.z
  for(const q of free?flights(line,steps):treads(steps,length,line[0][2],line.at(-1)[2])){
    // Down to the ground under it: where a switchback climbs over its own landing, a stone pier holds it up.
    const p=along(line,q.s)
    if(!here(p))continue
    if(late())yield
    const deep=free?q.rise+.45:Math.max(q.rise+.45,q.top-terrain(t,p.x,p.z)+.3)
    if(free&&(q.flat&&q.depth>1.5||q.mid)){const low=terrain(t,p.x,p.z)-.3,high=q.top-deep+.05;if(high-low>1)box(t.g,stone,p.x,(low+high)/2,p.z,.4,high-low,wide*.6).rotation.y=-Math.atan2(p.dz,p.dx)}
    box(t.g,stone,p.x,q.top-deep/2,p.z,q.depth+.02,deep,wide).rotation.y=-Math.atan2(p.dz,p.dx)
    box(t.g,edge,p.x+p.dx*(q.depth/2-.04),q.top+.005,p.z+p.dz*(q.depth/2-.04),.08,.012,wide).rotation.y=-Math.atan2(p.dz,p.dx)
  }
  if(!g.rail)return
  // Posts every 2 m and a rail 0.9 m over the nosing line, on both sides.
  const posts=Math.max(1,Math.round(length/2))
  for(const side of [-1,1]){
    let last=null
    for(let i=0;i<=posts;i++){
      if(i%8===7&&late())yield
      const p=along(line,length*i/posts),x=p.x-p.dz*side*wide/2,z=p.z+p.dx*side*wide/2,y=p.h+.9
      if(here({x,z}))box(t.g,iron,x,y-.45,z,.05,.95,.05)
      if(last&&here({x,z})){const l=Math.hypot(x-last.x,z-last.z),rise=y-last.y;box(t.g,iron,(x+last.x)/2,(y+last.y)/2,(z+last.z)/2,Math.hypot(l,rise)+.04,.05,.05).rotation.set(0,-Math.atan2(z-last.z,x-last.x),Math.atan2(rise,l))}
      last={x,y,z}
    }
  }
}
// A landing or path of the stairs that the ground under it falls away from: paving on a stone pier, every metre.
function landing(t,g){
  const n=Math.ceil(g.length)
  for(let i=0;i<n;i++){
    const p=along(g.line,(i+.5)*g.length/n),under=terrain(t,p.x,p.z)
    if(p.h-under<.12)continue
    const deep=p.h-under+.3,turn=-Math.atan2(p.dz,p.dx)
    box(t.g,stone,p.x,p.h-deep/2,p.z,g.length/n+.05,deep,g.width-.3).rotation.y=turn
  }
}
// The gateway: dark arched openings over both walls the way goes through and a plastered vault between them.
function passage(t,gate,b){
  const ends=crossings(reach(gate.line),b.line)
  if(ends.length<2)return
  const [a,c]=ends,y=Math.min(t.height(a.x,a.z),t.height(c.x,c.z)),high=3.2,wide=gate.half*2
  for(const w of ends){
    const turn=-Math.atan2(w.dz,w.dx)
    box(t.g,dark,w.x,y+high/2,w.z,wide,high,.7).rotation.y=turn
    box(t.g,dark,w.x,y+high+.25,w.z,wide*.7,.5,.7).rotation.y=turn
    box(t.g,0xc2b69d,w.x,y+high+.62,w.z,wide+.5,.24,.8).rotation.y=turn
  }
  const l=Math.hypot(c.x-a.x,c.z-a.z),turn=-Math.atan2(c.z-a.z,c.x-a.x),mx=(a.x+c.x)/2,mz=(a.z+c.z)/2,nx=-(c.z-a.z)/l,nz=(c.x-a.x)/l
  for(const s of [-1,1])box(t.g,plaster,mx+nx*s*(gate.half+.15),y+high/2,mz+nz*s*(gate.half+.15),l,high+.6,.3).rotation.y=turn
  box(t.g,plaster,mx,y+high+.4,mz,l,.3,wide+.6).rotation.y=turn
  box(t.g,sett,mx,y+.02,mz,l,.04,wide).rotation.y=turn
}
