// B1500: an OSM bridge over water (no measured deck) had only its road strips at the deck height, so a village
// footbridge looked like a path on the water. Now a slab under the deck and a railing along each side, in pieces
// that follow its hump (streets.js overWater), drawn by the tile that holds each piece.
// B1539: every other OSM bridge without a measured deck too (over a road, a railway or a dip): a slab where the deck
// stands clear of the ground, a concrete parapet with a steel rail on top along a carriageway's sides (a footbridge
// keeps its railing) and a pillar every 16 m where it stands high, never on a road or track under it
// (markings-rules.js bridgePieces). Boxes, so they join the tile's batched shapes and cost no draw calls.
// B1771: one body along each bridge (deck-ribbon.js, bridge-strip.js), all of them one mesh of the tile.
import {overWater,terrain,deck} from './streets.js'
import {carrier} from './grades.js'
import {bridgePieces} from './markings-rules.js'
import {distance} from './shapes.js'
import {ribbonOf,stationing} from './deck-ribbon.js'
import {strips} from './bridge-strip.js'
import {onTrack} from './track-way.js' // B2139
import {late,finish} from './build-steps.js'

export const waterBridges=(t,fitted)=>finish(bridging(t,fitted))
// B1982: a piece at a time, for the tile build (city.js).
export function* bridging(t,fitted){
  const grades=t.grid&&t.grades?.length?t.grades:null,list=(t.ways||[]).filter(w=>w.bridge&&w.line?.length>1&&!(grades&&carrier(grades,w)))
  if(!list.length)return
  const here=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z,ground=(x,z)=>terrain(t,x,z),mesh=strips(t,ground)
  for(const w of list){
    if(late())yield
    const water=overWater(t,w),foot=w.width<4,kind=foot?'wood':water.over?'steel':'parapet'
    // A hump over water is laid in short pieces, as its road is (streets.js).
    const r=ribbonOf(t,w)
    if(!r)continue
    const at=yield* stationing(t,r,water.lift?1.5:4)
    // The slab where the deck stands clear of the ground, its top just under the road.
    const gap=(a,b)=>(a.y+b.y)/2-ground((a.x+b.x)/2,(a.z+b.z)/2),deep=(a,b)=>water.over?.3:Math.min(.7,Math.max(.25,gap(a,b)))
    if(late())yield
    for(let i=1;i<at.length;i++){
      if(late())yield
      const a=at[i-1],b=at[i]
      if(!a||!b||!here((a.x+b.x)/2,(a.z+b.z)/2))continue
      const d=deep(a,b),d0=at[i-2]?Math.min(d,deep(at[i-2],a)):d,d1=at[i+1]?Math.min(d,deep(b,at[i+1])):d
      if(water.over||gap(a,b)>.15)mesh.beam(a,b,{d0,d1,caps:[i===1,i===at.length-1],tint:foot?'plank':'concrete',lip:.3})
      mesh.rails(a,b,kind,fitted?.has(w)||fitted) // B1534: true where the city model supplies the railing
    }
    if(water.over||fitted?.has(w))continue
    if(late())yield
    // A pillar under the middle, from the slab down into the ground, never on a road or track.
    const under=t.ways.filter(o=>o!==w&&!o.bridge&&o.width>=2)
    const blocked=(x,z)=>under.some(o=>distance(o.line,x,z,o.width/2+1.2)<o.width/2+1.2)||onTrack(t,x,z,.8)
    for(const p of bridgePieces(w.line,(x,z)=>deck(t,x,z,w),ground,blocked))if(p.pillar&&here(p.x,p.z)){
      const e=at.find(q=>q)?.sides[0].e||w.width/2
      mesh.box(p.x,p.y-p.gap-.3,p.z,Math.sin(p.a),Math.cos(p.a),Math.min(2.4,e*.6),p.gap-.2,1.2,'pier',{top:false,stops:true})
    }
  }
  if(late())yield
  mesh.finish()
}
