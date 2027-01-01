// B2031: the islands' castle, windmills, lighthouses and stone fences drawn (island-place.js says where). A tile puts all of its own
// into one mesh of the shared painted material; the sails are a mesh each, turned by island-work.js while one is near.
import {group,lit} from './art.js'
import {floors} from './clearings.js'
import {late} from './build-steps.js'
import {solid} from './shapes.js'
import {now} from './season.js'
import {LAMP,ROOM} from './lit-rules.js'
import {sheetMesh} from './vargamae-art.js'
import {meshOf} from './vabaohu-art.js'
import {within} from './roadway.js'
import * as F from './old-farm-kit.js'
import * as K from './old-village-kit.js'
import * as P from './island-place.js'
import {castle,lanterns,litPanes} from './castle-art.js' // B2276
import {bodies,floorOf} from './castle-rules.js'
import {works,wayIn} from './island-work-rules.js'
import {beacon} from './lighthouse-art.js' // B2378
import {towerOf,walls,LAMP_UP,floorOf as towerFloor,at as inTower} from './lighthouse-rules.js'
import {terrain} from './streets.js'

export const sails=new Map() // mill id -> {mesh, x, z} while its tile stands
const dark=0x2b2a2c
export function lighthouse(s,l,base){
  const round=14,at=t=>l.r0+(l.r1-l.r0)*t
  const cuts=[...new Set([0,1,...(l.bands||[]).flatMap(b=>b.slice(0,2))])].sort((a,b)=>a-b)
  s.lathe(0xb9b2a0,0,0,[[-base,l.r0+.7],[.6,l.r0+.6]],round)
  for(let i=1;i<cuts.length;i++){const c=(l.bands||[]).find(b=>cuts[i-1]>=b[0]&&cuts[i]<=b[1])?.[2]||l.colour,n=Math.max(1,Math.round((cuts[i]-cuts[i-1])*4));s.lathe(c,0,0,Array.from({length:n+1},(_,k)=>{const t=cuts[i-1]+(cuts[i]-cuts[i-1])*k/n;return [t*l.h,at(t)]}),round)}
  for(let y=4,k=0;y<l.h-2;y+=4.5,k++)s.box(dark,Math.sin(k*1.2)*at(y/l.h),y,Math.cos(k*1.2)*at(y/l.h),.5,.9,.16,k*1.2)
  s.box(0x4d3826,0,1.2,at(0)+.02,1.1,2.3,.2)
  // The gallery, the glass and the red cap.
  const r=l.r1;s.lathe(0x3b3e42,0,0,[[l.h-.05,r+.75],[l.h+.2,r+.75]],round);for(let i=0;i<14;i++){const a=i*Math.PI/7,b=a+Math.PI/7,R=r+.65;s.pole(0x3b3e42,[Math.cos(a)*R,l.h+.2,Math.sin(a)*R],[Math.cos(a)*R,l.h+1.2,Math.sin(a)*R],.03,3);s.pole(0x3b3e42,[Math.cos(a)*R,l.h+1.2,Math.sin(a)*R],[Math.cos(b)*R,l.h+1.2,Math.sin(b)*R],.03,3)}
  s.lathe(0xf0ede6,0,0,[[l.h+.2,r*.62],[l.h+1.1,r*.62]],10);s.lathe(0x5e7a88,0,0,[[l.h+1.1,r*.58],[l.h+2.7,r*.58]],10);s.lathe(0xa32f28,0,0,[[l.h+2.7,r*.78],[l.h+3.5,r*.45],[l.h+4,.1]],10)
  s.pole(F.colours.iron,[0,l.h+3.9,0],[0,l.h+5.2,0],.05,4)
}
floors.push(function*(t){
  const own=(x,z)=>P.owns(t,x,z),village=Math.abs(t.x-P.koguva.x)<150+P.koguva.r&&Math.abs(t.z-P.koguva.z)<150+P.koguva.r
  if(!village&&!P.near(t))return
  t.keep.push(...P.clear.filter(([x,z,r])=>Math.abs(x-t.x)<150+r&&Math.abs(z-t.z)<150+r))
  const s=new F.Sheet(),ground=(x,z)=>t.height(x,z),snow=now.season==='winter'
  const add=(x,z,w,d,top,a=0)=>t.solids.push(Object.assign(solid(x,z,w,d,top,a),{free:true}))
  const C=P.castle
  if(own(C.x,C.z)){
    // Its walls stand on the highest ground round it; what hangs over the passage also keeps the rain and the camera off.
    const y=[[-1,-1],[1,-1],[1,1],[-1,1],[0,1],[0,-1]].map(([e,f])=>{const q=P.inCastle(e*C.l/2,f*C.d/2);return ground(q.x,q.z)}),up=Math.max(...y)+.05
    castle(s.frame(C.x,up,C.z,C.a),ground,up,up-Math.min(...y)+1,snow);if(late())yield
    const has=bodies(ground,up);t.solids.push(...has.solids,...has.lids);(t.lids??=[]).push(...has.lids);(t.covers??=[]).push(...has.lids);t.props.push(...has.props)
    const g=group(t.g,C.x,up,C.z,C.a),low=floorOf(ground)-up;for(const [u,h,v] of lanterns)lit(g,0xffd9a0,LAMP,u,low+h+.2,v,.17,.34,.17)
    for(const q of litPanes)lit(g,0x3b3428,ROOM,...q)
    if(late())yield
  }
  for(const m of P.mills)if(own(m.x,m.z)){
    const y=ground(m.x,m.z);K.mill(s.frame(m.x,y,m.z,m.a),m,snow);const w=m.kind==='dutch'?m.r0*1.7:m.w*1.35;add(m.x,m.z,w,w,y+m.up+m.h,m.a)
    const h=P.hub(m),q=new F.Sheet();K.sails(q.frame(0,0,0,0),m.sail);const g=group(t.dynamic,h.x,y+h.y,h.z,h.a),mesh=sheetMesh(q,g,'Tuulik: '+m.id)
    mesh.geometry.translate(mesh.position.x,mesh.position.y,mesh.position.z);mesh.position.set(0,0,0);mesh.rotation.z=.5+Math.abs(m.x)%1;sails.set(m.id,{mesh,x:m.x,z:m.z});if(late())yield
  }
  for(const l of P.lights)if(own(l.x,l.z)){
    const w=towerOf(l.id)
    // B2378: those of Hiiumaa are gone up (lighthouse-rules.js): walls with a way in between, and a roof over the stair.
    if(w){
      const up=towerFloor(w,(x,z)=>terrain(t,x,z));let low=up;for(let i=0;i<8;i++){const q=i*Math.PI/4,r=w.id==='kopu'?11.5:w.hull+.2;low=Math.min(low,ground(w.x+Math.sin(q)*r,w.z+Math.cos(q)*r))}
      yield* beacon(s.frame(w.x,up,w.z,w.a),w,up-low+.6)
      for(const [u,v,wide,deep,top,q] of walls(w)){const o=inTower(w,u,v);add(o.x,o.z,wide,deep,up+top,w.a+q)}
      const line=Array.from({length:9},(_,i)=>[w.x+Math.sin(i*Math.PI/4)*1.9,w.z+Math.cos(i*Math.PI/4)*1.9]);(t.covers??=[]).push({line,h:up+w.h+3,base:up+2.3,minX:w.x-1.9,maxX:w.x+1.9,minZ:w.z-1.9,maxZ:w.z+1.9})
      lit(group(t.g,w.x,up,w.z),0xfff0c0,LAMP,0,w.h+LAMP_UP,0,.62,1,.62);if(late())yield
      continue
    }
    const r=l.r0,up=Math.max(...[[0,0],[r,0],[-r,0],[0,r],[0,-r]].map(([e,f])=>ground(l.x+e,l.z+f))),low=Math.min(...[[0,0],[r,0],[-r,0],[0,r],[0,-r]].map(([e,f])=>ground(l.x+e,l.z+f)))
    lighthouse(s.frame(l.x,up,l.z,l.a||0),l,up-low+.8);add(l.x,l.z,l.r0*1.85,l.r0*1.85,up+l.h,l.a||0)
    lit(group(t.g,l.x,up,l.z),0xfff0c0,LAMP,0,l.h+1.9,0,l.r1*1.1,1.2,l.r1*1.1);if(late())yield
  }
  if(village){
    // The stone fences stand two metres off a way, with gaps where another way or a house is and every so often for a gate.
    const ways=t.ways.filter(w=>w.width<9&&w.line.some(([x,z])=>P.fenced(x,z))),houses=(t.blocks||[]).map(b=>b.line)
    const gates=works.filter(q=>P.fenced(q.at.x,q.at.z)).flatMap(q=>wayIn(q.at,t.ways)) // B2276: open towards who asks for help behind it
    const free=(x,z,me)=>own(x,z)&&!gates.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)&&P.fenced(x,z)&&!ways.some(w=>{const r=w.width/2+(w===me?1.6:2.4);for(let i=1;i<w.line.length;i++){const [a,b]=w.line[i-1],[c,d]=w.line[i],l=(c-a)**2+(d-b)**2||1,k=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l));if(Math.hypot(x-a-(c-a)*k,z-b-(d-b)*k)<r)return true}return false})&&!houses.some(l=>within(l,x,z)||l.some(([u,v])=>Math.hypot(u-x,v-z)<1.6))
    for(const w of ways)for(const e of [-1,1]){
      let run=[],n=0
      const flush=()=>{if(run.length>3){K.dryWall(s,run,ground,1.05,snow);for(let i=0;i+1<run.length;i+=2){const [a,b]=run[i],[c,d]=run[Math.min(run.length-1,i+2)];add((a+c)/2,(b+d)/2,Math.hypot(c-a,d-b),.75,ground((a+c)/2,(b+d)/2)+1,Math.atan2(b-d,c-a))}}run=[]}
      const line=[...F.along(w.line,1.6)]
      for(let i=0;i<line.length;i++){const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,o=e*(w.width/2+2),x=line[i].x-(b.z-a.z)/l*o,z=line[i].z+(b.x-a.x)/l*o;if(++n%26<23&&free(x,z,w)){run.push([x,z]);t.keep.push([x,z,1.2])}else flush();if(i%12===0&&late())yield}
      flush()
    }
  }
  yield
  if(s.at.length)yield* meshOf(s,t.g,'Saarte vaatamisväärsused')
})
