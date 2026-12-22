// B1539: street lamps along the main roads, every 34 m on the pavement by the kerb with the arm over the road
// (markings-rules.js lampPosts). The same post as the verges' (verges.js), so it adds instances to the tile's
// batched shapes and no draw calls; a thing a car knocks over (B1384), its head in t.lamps, where night.js lights it
// from dusk one by one (B1223) with its warm pool of light on the ground under it.
import {group} from './art.js'
import {furnish} from './verges.js'
import {lampPosts,lampLit,lampAt,lampTries,lampEvery} from './markings-rules.js'
import {lengthOf} from './road-joins.js'
import {builtUp} from './speeding-rules.js'
import {post} from './props-rules.js'
import {thing,stand,keep} from './thing-rules.js'
import {deck,road,terrain} from './streets.js'
import {carrier,underDeck} from './grades.js'
import {waterbed} from './sea.js'
import {covered} from './balta.js'
import {kept} from './clearings.js'

// B1716: a post whose spot is taken moves to the nearest free one (lampTries) instead of being left out, and the named
// streets inside the towns have them: those of the noise maps' cities (way.noise) and where houses stand close.
const close=(b,x,z,r=16)=>b.line?x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r:Math.hypot(b.x-x,b.z-z)<b.w+b.d+r
const apart=15 // metres between two lamps at least, the verges' ones too
export function* roadLamps(t,inside,distance){
  const own=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  const grades=t.grid&&t.grades?.length?t.grades:null
  const tracks=[...t.rails,...t.trams||[]]
  t.lamps??=[]
  for(const way of t.ways){
    if(way.width<5||grades&&carrier(grades,way))continue
    const [u,v]=way.line[way.line.length>>1]
    if(!lampLit(way,true)||!lampLit(way)&&way.noise==null&&!builtUp(t.blocks||[],u,v))continue
    const posts=lampPosts(way,lampEvery,true).filter(l=>own(l.x,l.z))
    if(!posts.length)continue
    const long=lengthOf(way.line)
    // Off every other carriageway and pavement, track, house, deck and thing. tight: on the edge of a pavement that runs
    // along the street, still clear of its middle, where people walk, or close by a cycle track, off it.
    const free=({x,z,a},near,walls,tight)=>{
      if(!own(x,z)||Math.hypot(x,z)<31)return false
      for(const w of near){
        const gap=w.width/2+(w.width>=6?2.2:.7),d=distance(w.line,x,z,gap)
        if(d<gap&&!(tight&&w.width<3&&d>(w.bike?w.width/2+.15:.75)&&beside(w,x,z,a)))return false
      }
      return !(walls.some(b=>inside(b,x,z,.6))||tracks.some(l=>distance(l,x,z,3)<3)||grades&&underDeck(grades,x,z,1.5)
        ||t.lamps.some(l=>Math.hypot(l[0]-x,l[2]-z)<apart)||t.things?.some(q=>Math.hypot(q.x-x,q.z-z)<2.5)||t.rides.some(v=>Math.hypot(v.x-x,v.z-z)<1.5)||waterbed(t,x,z)||covered(x,z,1)||kept(t,x,z))
    }
    const beside=(w,x,z,a)=>{const u=Math.cos(a)*3,v=-Math.sin(a)*3;return distance(w.line,x+u,z+v,2)<2&&distance(w.line,x-u,z-v,2)<2}
    for(const due of posts){
      yield
      const near=t.ways.filter(w=>w!==way&&w.width>=2&&distance(w.line,due.x,due.z,23)<23),walls=t.solids.filter(b=>close(b,due.x,due.z))
      let spot=null
      for(const side of [due.side,-due.side]){ // the other kerb, a divided street's middle strip too, when all of its own is taken
        if(side!==due.side)yield
        for(const [on,back,tight] of lampTries){
          const d=due.along+on
          if(d<5||d>long-5||!free(spot=lampAt(way,d,side,back),near,walls,tight)){spot=null;continue}
          break
        }
        if(spot)break
      }
      if(!spot)continue
      yield
      const {x,z,a}=spot
      const y=deck(t,x,z,way)??road(t,x,z)??terrain(t,x,z),g=group(t.g,x,y,z,a)
      furnish(g,0)
      const q=stand(t,thing('lamp',x,y,z),[g],post(x,z,.12,y+5.5))
      keep(q,t.lamps,[x+Math.sin(a),y+5.13,z+Math.cos(a),+(way.width>=7)]) // the last: over a wide street (night-rules.js poolSize)
    }
  }
}
