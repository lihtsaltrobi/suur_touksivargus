// B1618: more litter bins and bollards along the town's pavements, by general rules. A bin by every bus stop pole, by
// about half the benches, at some crossings and a few metres along from a shop's door; each at the pavement's outer
// edge, out of the walkers' line by the kerb. Bollards in pairs at both ends of a crossing's dropped kerb, on the
// granite, on the streets of the pre-war centre, the Old Town and the main roads, and along a square's kerb, where
// cars would otherwise stand on the flush kerb. Never where something stands already (street-bins.js asks the tile).
// Pure, for street-bins.js and the tests.
import {prewar} from './housing-rules.js'
import {roadClass} from './jams-rules.js'
import {halfAt} from './street-edge-rules.js'
import {thingBy} from './shapes.js'

// Metres. inset: a bin's middle from the pavement's outer edge; stop/bench/crossing/shop: how far along the street
// from what it stands by; share: of the benches and crossings that get one (by place); apart: the least room between
// two bins of ours, and from a bin there already (near). bollard: kerb (its middle from the carriageway), gap (past
// the dropped kerb's end), pair (between the two of a pair), square (apart along a square's kerb).
export const BINS={inset:.45,stop:1.8,bench:1.4,crossing:2.8,shop:5.5,share:{bench:.5,crossing:.35,shop:.6},apart:14,near:9}
export const BOLLARD={kerb:.3,gap:.5,pair:1.4,square:3,r:.08,h:.9}
export const hash=(x,z,s=0)=>{let h=Math.imul(Math.round(x*10)+s*7919,73856093)^Math.imul(Math.round(z*10),19349663);h=Math.imul(h^h>>>15,0x2c1b3c6d);return ((h^h>>>13)>>>0)/4294967296}

// The street nearest to x,z within reach metres: the way, its middle line's point there, heading (tx,tz), the normal
// towards x,z (nx,nz), and how far x,z lies from the carriageway's edge (e). ways: [{line,width}], only streets of 6 m
// or more with pavements are asked.
export function frameOf(ways,x,z,reach=25){
  // B2302: the nearest piece by its numbers, one frame at the end.
  let way=null,d=0,px=0,pz=0,tx=0,tz=0,side=0
  for(let k=0;k<ways.length;k++){
    const w=ways[k],line=w.line
    if(!(w.width>=6)||!(line?.length>1))continue
    for(let i=1;i<line.length;i++){
      const p=line[i-1],q=line[i],ax=p[0],az=p[1],dx=q[0]-ax,dz=q[1]-az,l2=dx*dx+dz*dz
      if(l2<.01)continue
      const f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2)),X=ax+dx*f,Z=az+dz*f,D=Math.hypot(x-X,z-Z)
      if(D>reach||way&&D>=d)continue
      const l=Math.sqrt(l2)
      way=w;d=D;px=X;pz=Z;tx=dx/l;tz=dz/l;side=(x-ax)*tz-(z-az)*tx>=0?1:-1
    }
  }
  if(!way)return null
  // (tz,-tx) is the line's left, side +1 in streets.js. B1745: half: to the asphalt's edge there, also where the street widens (street-edge-rules.js).
  const half=halfAt(way,x,z)
  return {way,x:px,z:pz,tx,tz,nx:tz*side,nz:-tx*side,side,d,e:d-half,half}
}
// A bin's spot along a frame: `along` metres along the street from its point, on the pavement W metres wide.
export const binAt=(f,along,W)=>{const o=(f.half??f.way.width/2)+Math.max(.6,W-BINS.inset);return {x:f.x+f.tx*along+f.nx*o,z:f.z+f.tz*along+f.nz*o,a:Math.atan2(f.tx,f.tz)}}
// Whether a street gets bollards at its crossings: the main roads, and every street in the pre-war centre and the
// Old Town. labels: areas.js labelsAt.
export function bollardStreet(way,labels=[]){
  const q=labels[3]||''
  return roadClass(way)==='main'||prewar.has(q)
}
// The bollards at one crossing (crossings-rules.js: p its middle, dir the street's heading, near/far along it) on the
// sides with a pavement (+1 its left, -1 its right): a pair past each end of the dropped kerb. wider(s): what the
// street is wider there on that side.
export function crossingBollards(c,sides,width,wider=()=>0){
  const half=Math.abs(c.far-c.near)/2+BOLLARD.gap,[dx,dz]=c.dir,out=[]
  for(const s of sides)for(const k of [-1,1])for(const extra of [0,BOLLARD.pair]){
    const along=k*(half+extra),o=s*(width/2+wider(s)+BOLLARD.kerb)
    out.push({x:c.p[0]+dx*along+dz*o,z:c.p[1]+dz*along-dx*o})
  }
  return out
}
// Keeps the first of any spots closer than apart metres, in order.
export function spaced(list,apart,taken=[]){
  const out=[]
  for(const q of list)if(!thingBy(taken,q.x,q.z,apart)&&!thingBy(out,q.x,q.z,apart))out.push(q)
  return out
}
// Metres along a way's line to the foot of a frame (frameOf). B1283: shared with the bike racks (street-stories.js).
export function alongOf(way,f){
  let s=0
  for(let i=1;i<way.line.length;i++){
    const [ax,az]=way.line[i-1],[bx,bz]=way.line[i],len=Math.hypot(bx-ax,bz-az),u=f.x-ax,v=f.z-az
    if(Math.abs(u*(bz-az)-v*(bx-ax))<1e-3*len&&u*(bx-ax)+v*(bz-az)>=-1e-6&&u*(bx-ax)+v*(bz-az)<=len*len+1e-6)return s+Math.hypot(u,v)
    s+=len
  }
  return s/2
}
