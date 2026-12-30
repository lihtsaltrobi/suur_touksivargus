// B1618: the extra bins and bollards of a tile's pavements (street-bins-rules.js), put up last of the street's things,
// clear of everything that stands there already: the lamps, signs (B977), adverts (B1617), shelters, benches, trees,
// parked cars and scooters, doors and the crossings. Drawn with the tile's shared shapes (verges.js furnish(), prims),
// so they add instances, not draw calls; each is a thing a car knocks over (B1384).
import {group,cyl} from './art.js'
import {furnish} from './verges.js'
import {post} from './props-rules.js'
import {thing,stand} from './thing-rules.js'
import {furnitureLook} from './repeat-rules.js'
import {kerbs} from './streets.js'
import {edges} from './road-joins.js'
import {labelsAt} from './areas.js'
import {late} from './build-steps.js'
import {solidsBy} from './squares-rules.js'
import {thingBy} from './shapes.js'
import {waterbed} from './sea.js'
import {onTrack,onPlatform} from './track-way.js' // B2139
import {flareAt,halfAt} from './street-edge-rules.js' // B1745
import {place} from './street-model.js' // B1825
import {BINS,BOLLARD,frameOf,binAt,bollardStreet,crossingBollards,spaced,alongOf,hash} from './street-bins-rules.js'

const steel=0x2b2f33,band=0xe8e6df
export function* streetBins(t,inside){
  const own=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  const shared=kerbs(t),ways=(t.ways||[]).filter(w=>w.width>=6&&!w.bridge&&!w.tunnel)
  const crossings=shared.zebras
  // Taken: things and solids standing there, kept spots (doors, car ends), parked cars and scooters, houses, water.
  const things=t.things||[]
  const busy=(x,z,r)=>thingBy(things,x,z,r+.6)||propAt(t.props,x,z,r)||keptAt(t.keep,x,z)||thingBy(t.rides,x,z,1.5)||
    solidAt(solidsBy(t.solids,x,z),x,z,r,inside)||waterbed(t,x,z)||onTrack(t,x,z,r)||thingBy(t.schools,x,z,3)
  // On a pavement of that street, off every carriageway, and off a crossing's dropped kerb.
  const onCrossing=(x,z,r)=>crossings.some(c=>{const u=x-c.p[0],v=z-c.p[1],a=Math.abs(u*c.dir[0]+v*c.dir[1]),s=Math.abs(u*c.dir[1]-v*c.dir[0]);return a<Math.abs(c.far-c.near)/2+.3+r&&s<c.way.width/2+4})
  const paved=(f,x,z)=>{const g=frameOf([f.way],x,z,40);return !!g&&g.e>0&&!shared.under(x,z,null,-.3)&&!!(edges(f.way,alongOf(f.way,g))&(g.side>0?8:4))}
  const bins=[],bollards=[]
  const tryBin=(f,from,along)=>{
    if(!f||f.e<-.2||!(f.way.width>=6))return
    const W=shared.width(f.way)
    // Next to it, or a step further if a shelter or a bench stands there.
    for(const [k,m] of [[1,0],[-1,0],[1,1.6],[-1,1.6]]){
      const q=binAt(f,from+k*(along+m),W)
      if(own(q.x,q.z)&&paved(f,q.x,q.z)&&!onCrossing(q.x,q.z,1)&&!onPlatform(t,q.x,q.z,0)&&!busy(q.x,q.z,.5)){bins.push(q);return}
    }
  }
  // By a bus stop's pole, half the benches and shops, a share of the crossings.
  for(const q of things){
    if(late())yield
    if(q.kind!=='stop'&&q.kind!=='bench')continue
    if(q.kind==='bench'&&hash(q.x,q.z,3)>=BINS.share.bench)continue
    const f=frameOf(ways,q.x,q.z,12)
    if(f)tryBin(f,0,q.kind==='stop'?BINS.stop:BINS.bench)
  }
  for(const p of t.places||[]){
    if(late())yield
    if(!Number.isFinite(p.x)||!own(p.x,p.z)||hash(p.x,p.z,5)>=BINS.share.shop)continue
    tryBin(frameOf(ways,p.x,p.z,22),0,BINS.shop)
  }
  for(const c of crossings){
    if(late())yield
    if(!own(...c.p)||hash(c.p[0],c.p[1],7)>=BINS.share.crossing)continue
    const s=hash(c.p[0],c.p[1],8)<.5?1:-1,o=c.way.width/2+1,x=c.p[0]+c.dir[1]*o*s,z=c.p[1]-c.dir[0]*o*s
    const f=frameOf([c.way],x,z,c.way.width)
    if(f)tryBin({...f,x:c.p[0],z:c.p[1]},0,Math.abs(c.far-c.near)/2+BINS.crossing)
  }
  // Bollards at the dropped kerbs of the town's crossings.
  const labels=new Map(),townOf=way=>{
    if(!labels.has(way)){const m=way.line[way.line.length>>1];labels.set(way,bollardStreet(way,t.areas?.length?labelsAt(t.areas,m[0],m[1]):[]))}
    return labels.get(way)
  }
  for(const c of crossings){
    if(late())yield
    if(!own(...c.p)||c.way.width<6||c.way.bridge||!townOf(c.way))continue
    const bits=edges(c.way,(c.near+c.far)/2),sides=[[-1,4],[1,8]].filter(([,b])=>bits&b).map(([s])=>s)
    for(const q of crossingBollards(c,sides,c.way.width,s=>flareAt(c.way,(c.near+c.far)/2,s)))if(own(q.x,q.z)&&!shared.under(q.x,q.z,null,-.2)&&!busy(q.x,q.z,.15))bollards.push(q)
  }
  // And along the kerb by a square (the measured Vabaduse väljak, B1481).
  for(const ring of t.plaza?.paving||[])for(const w of ways){
    if(late())yield
    for(let i=1;i<w.line.length;i++){
      const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],len=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/len,dz=(bz-az)/len
      for(let d=BOLLARD.square/2;d<len;d+=BOLLARD.square)for(const s of [-1,1]){
        const o=s*(halfAt(w,ax+dx*d+dz*s,az+dz*d-dx*s)+BOLLARD.kerb),x=ax+dx*d+dz*o,z=az+dz*d-dx*o,u=x+dz*s*3,v=z-dx*s*3
        if(own(x,z)&&inRing(ring,u,v)&&!onCrossing(x,z,.3)&&!shared.under(x,z,null,-.2)&&!busy(x,z,.15))bollards.push({x,z})
      }
    }
  }
  const prior=things.filter(q=>q.kind==='bin')
  for(const q of spaced(bins.filter(q=>!prior.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<BINS.near)),BINS.apart)){
    if(late())yield
    const y=t.height(q.x,q.z),{look,turn}=furnitureLook(2,q.x,q.z),g=group(t.g,q.x,y,q.z,q.a+turn)
    furnish(g,2,look)
    stand(t,thing('bin',q.x,y,q.z),[g],post(q.x,q.z,.3,y+1))
  }
  for(const q of spaced(bollards.filter(q=>!onTrack(t,q.x,q.z,.4)),.9)){ // B2175
    if(late())yield
    const y=t.height(q.x,q.z),g=group(t.g,q.x,y,q.z,0)
    if(!place(g,'bollard')){
      cyl(g,steel,0,BOLLARD.h/2,0,.13,BOLLARD.h,.13)
      cyl(g,band,0,BOLLARD.h-.13,0,.135,.07,.135)
      cyl(g,steel,0,BOLLARD.h+.02,0,.1,.05,.1)
    }
    stand(t,thing('bollard',q.x,y,q.z),[g],post(q.x,q.z,BOLLARD.r,y+BOLLARD.h))
  }
  return {bins:bins.length,bollards:bollards.length}
}
const propAt=(list,x,z,r)=>{if(list)for(let i=0;i<list.length;i++){const b=list[i];if(Math.abs(b.x-x)<6&&Math.abs(b.z-z)<6&&inBox(b,x,z,r))return true}return false}
const keptAt=(list,x,z)=>{if(list)for(let i=0;i<list.length;i++){const q=list[i];if(Math.hypot(q[0]-x,q[1]-z)<q[2])return true}return false}
const solidAt=(list,x,z,r,inside)=>{for(let i=0;i<list.length;i++){const b=list[i];if(b.line?inside(b,x,z,r+.2):inBox(b,x,z,r))return true}return false}
const inBox=(b,x,z,r)=>{const u=x-b.x,v=z-b.z,c=b.c??1,s=b.s??0;return Math.abs(u*c-v*s)<(b.w||0)/2+r&&Math.abs(u*s+v*c)<(b.d||0)/2+r}
const inRing=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const p=ring[i],q=ring[j],a=p[0],b=p[1],u=q[0],v=q[1];if(b>z!==v>z&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
