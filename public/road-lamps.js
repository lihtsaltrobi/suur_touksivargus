// B1539: street lamps along the main roads, every 34 m on the pavement by the kerb with the arm over the road
// (markings-rules.js lampPosts). The same post as the verges' (verges.js), so it adds instances to the tile's
// batched shapes and no draw calls; a thing a car knocks over (B1384), its head in t.lamps, where night.js lights it
// from dusk one by one (B1223) with its warm pool of light on the ground under it.
import {cyl,group,spire} from './art.js'
import {furnish} from './verges.js'
import {lampPosts,lampLit,lampAt,lampTries,lampEvery,pathLamps,pathLit,arms} from './markings-rules.js'
import {lengthOf} from './road-joins.js'
import {builtUp} from './speeding-rules.js'
import {post} from './props-rules.js'
import {thing,stand,keep} from './thing-rules.js'
import {deck,laidAt,kerbs} from './streets.js'
import {carrier,underDeck} from './grades.js'
import {waterbed} from './sea.js'
import {covered} from './balta.js'
import {kept} from './clearings.js'
import {place,shaft,modelled} from './street-model.js' // B1825
import {anyAt,frameOf,nearer} from './shapes.js'
import {inTheWay} from './track-way.js' // B2139
import {late} from './build-steps.js'
import {lampAtPlace,crossroads} from './place-rules.js' // B2264

// B1716: a post whose spot is taken moves to the nearest free one (lampTries) instead of being left out, and the named
// streets inside the towns have them: those of the noise maps' cities (way.noise) and where houses stand close.
const close=(b,x,z,r=16)=>b.line?x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r:Math.hypot(b.x-x,b.z-z)<b.w+b.d+r
// B1982: what may matter to any of a way's posts, by the box round them: each post looked at every street and house of the tile.
function round(posts,ways,solids,reach){
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
  for(const {x,z} of posts){if(x<a)a=x;if(x>b)b=x;if(z<c)c=z;if(z>d)d=z}
  const by=(x0,x1,z0,z1,r)=>x0-r<=b&&x1+r>=a&&z0-r<=d&&z1+r>=c
  return {ways:ways.filter(w=>{const f=frameOf(w.line);return by(f[0],f[1],f[2],f[3],reach)}),
    solids:solids.filter(o=>o.line?by(o.minX,o.maxX,o.minZ,o.maxZ,16):by(o.x,o.x,o.z,o.z,o.w+o.d+16))}
}
const apart=15 // metres between two lamps at least, the verges' ones too
const apartPark=20 // and a path's from any other: a pavement by a lit street needs none of its own
// The lamp of a path: a slim post 3.9 m high with its lantern on top, a cap over the lit glass.
export function parkLamp(g){
  if(place(g,'parklamp'))return
  const frame=0x2b3a44
  cyl(g,frame,0,1.75,0,.085,3.5,.085)
  cyl(g,frame,0,.22,0,.17,.44,.17)
  cyl(g,0xffe68c,0,3.7,0,.27,.31,.27)
  spire(g,frame,0,3.96,0,.46,.2,.46)
}
export function* roadLamps(t,inside,distance){
  const own=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  const grades=t.grid&&t.grades?.length?t.grades:null
  t.lamps??=[]
  let met=null // the places where highways meet
  for(const way of t.ways){
    if(way.width<5)continue
    if(late())yield
    if(grades&&carrier(grades,way))continue
    const [u,v]=way.line[way.line.length>>1]
    if(!lampLit(way,true)||!lampLit(way)&&way.noise==null&&!builtUp(t.blocks||[],u,v))continue
    if(late())yield
    let posts=lampPosts(way,lampEvery,true)
    if(way.rural){met??=crossroads(kerbs(t).junctions,arms);posts=posts.filter((l,n)=>lampAtPlace(way,l.along,n,l.x,l.z,met))}
    posts=posts.filter(l=>own(l.x,l.z))
    if(!posts.length)continue
    const long=lengthOf(way.line),about=round(posts,t.ways,t.solids,23)
    // Off every other carriageway and pavement, track, house, deck and thing. tight: on the edge of a pavement that runs
    // along the street, still clear of its middle, where people walk, or close by a cycle track, off it.
    const free=({x,z,a},near,walls,tight)=>{
      if(!own(x,z)||Math.hypot(x,z)<31)return false
      for(const w of near){
        const gap=w.width/2+(w.width>=6?2.2:.7),d=distance(w.line,x,z,gap)
        if(d<gap&&!(tight&&w.width<3&&d>(w.bike?w.width/2+.15:.75)&&beside(w,x,z,a)))return false
      }
      return !(anyAt(walls,x,z,.6)||inTheWay(t,x,z,1.2)||grades&&underDeck(grades,x,z,1.5)
        ||t.lamps.some(l=>Math.hypot(l[0]-x,l[2]-z)<apart)||t.things?.some(q=>Math.hypot(q.x-x,q.z-z)<2.5)||t.rides.some(v=>Math.hypot(v.x-x,v.z-z)<1.5)||waterbed(t,x,z)||covered(x,z,1)||kept(t,x,z))
    }
    const beside=(w,x,z,a)=>{const u=Math.cos(a)*3,v=-Math.sin(a)*3;return distance(w.line,x+u,z+v,2)<2&&distance(w.line,x-u,z-v,2)<2}
    for(const due of posts){
      yield
      const near=about.ways.filter(w=>w!==way&&w.width>=2&&nearer(w.line,due.x,due.z,23))
      if(late())yield
      const walls=about.solids.filter(b=>close(b,due.x,due.z))
      let spot=null
      for(const side of [due.side,-due.side]){ // the other kerb, a divided street's middle strip too, when all of its own is taken
        if(side!==due.side)yield
        for(const [on,back,tight] of lampTries){
          if(late())yield // B1982
          const d=due.along+on
          if(d<5||d>long-5||!free(spot=lampAt(way,d,side,back),near,walls,tight)){spot=null;continue}
          break
        }
        if(spot)break
      }
      if(!spot)continue
      yield
      const {x,z,a}=spot
      const y=deck(t,x,z,way)??laidAt(t,x,z);if(late())yield
      const g=group(t.g,x,y,z,a)
      furnish(g,0);if(late())yield
      const q=stand(t,thing('lamp',x,y,z),[g],post(x,z,.12,y+5.5))
      if(modelled())q.shaft=shaft.lamp
      keep(q,t.lamps,[x+Math.sin(a),y+5.13,z+Math.cos(a),+(way.width>=7)]) // the last: over a wide street (night-rules.js poolSize)
    }
  }
  // B1736: the lit paths of the parks and yards, after the streets, whose lamps stand first.
  for(const way of t.ways){
    if(!pathLit(way)||grades&&carrier(grades,way))continue
    const posts=pathLamps(way).filter(l=>own(l.x,l.z))
    if(!posts.length)continue
    yield
    const long=lengthOf(way.line),about=round(posts,t.ways,t.solids,14)
    for(const due of posts){
      if(late())yield
      const near=about.ways.filter(w=>w!==way&&w.width>=1.5&&nearer(w.line,due.x,due.z,14)),walls=about.solids.filter(b=>close(b,due.x,due.z))
      let spot=null
      for(const on of [0,3,-3,6,-6]){
        if(late())yield
        for(const side of [due.side,-due.side]){
          const d=due.along+on,l=d>2&&d<long-2?lampAt(way,d,side,.55):null
          if(!l||!own(l.x,l.z)||Math.hypot(l.x,l.z)<31)continue
          const {x,z}=l
          if(near.some(w=>{return nearer(w.line,x,z,w.width/2+(w.width>=5?1.2:.4))})||anyAt(walls,x,z,.5)||inTheWay(t,x,z,1.2)
            ||grades&&underDeck(grades,x,z,1.5)||t.lamps.some(q=>Math.hypot(q[0]-x,q[2]-z)<apartPark)||t.things?.some(q=>Math.hypot(q.x-x,q.z-z)<1.2)||t.rides.some(v=>Math.hypot(v.x-x,v.z-z)<1.5)
            ||waterbed(t,x,z)||covered(x,z,1)||kept(t,x,z))continue
          spot=l;break
        }
        if(spot)break
      }
      if(!spot)continue
      yield
      const {x,z,a}=spot,y=laidAt(t,x,z),g=group(t.g,x,y,z,a)
      parkLamp(g)
      const q=stand(t,thing('lamp',x,y,z),[g],post(x,z,.09,y+4))
      if(modelled())q.shaft=shaft.parklamp
      keep(q,t.lamps,[x+Math.sin(a)*.03,y+3.7,z+Math.cos(a)*.03,0,.2]) // a hair towards the path: posters.js turns a poster by it; the last: how far its glow stands before its glass
    }
  }
}
