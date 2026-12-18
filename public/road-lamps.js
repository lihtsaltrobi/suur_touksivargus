// B1539: street lamps along the main roads, every 34 m on the pavement by the kerb with the arm over the road
// (markings-rules.js lampPosts). The same post as the verges' (verges.js), so it adds instances to the tile's
// batched shapes and no draw calls; a thing a car knocks over (B1384), its head in t.lamps, where night.js lights it
// from dusk one by one (B1223) with its warm pool of light on the ground under it.
import {group} from './art.js'
import {furnish} from './verges.js'
import {lampPosts} from './markings-rules.js'
import {post} from './props-rules.js'
import {thing,stand,keep} from './thing-rules.js'
import {deck,road,terrain} from './streets.js'
import {carrier,underDeck} from './grades.js'
import {waterbed} from './sea.js'
import {covered} from './balta.js'
import {kept} from './clearings.js'

export function* roadLamps(t,inside,distance){
  const own=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  const grades=t.grid&&t.grades?.length?t.grades:null
  t.lamps??=[]
  for(const way of t.ways){
    if(way.width<7||grades&&carrier(grades,way))continue
    const posts=lampPosts(way).filter(l=>own(l.x,l.z))
    if(!posts.length)continue
    yield
    for(const {x,z,a} of posts){
      // On its own pavement only: off every other carriageway and pavement, track, house, deck and thing.
      if(Math.hypot(x,z)<31||t.ways.some(w=>w!==way&&w.width>=2&&distance(w.line,x,z,w.width/2+(w.width>=6?2.2:.7))<w.width/2+(w.width>=6?2.2:.7)))continue
      if(t.solids.some(b=>inside(b,x,z,.6))||[...t.rails,...t.trams||[]].some(l=>distance(l,x,z,3)<3)||grades&&underDeck(grades,x,z,1.5))continue
      if(t.things?.some(q=>Math.hypot(q.x-x,q.z-z)<2.5)||t.rides.some(v=>Math.hypot(v.x-x,v.z-z)<1.5)||waterbed(t,x,z)||covered(x,z,1)||kept(t,x,z))continue
      const y=deck(t,x,z,way)??road(t,x,z)??terrain(t,x,z),g=group(t.g,x,y,z,a)
      furnish(g,0)
      const q=stand(t,thing('lamp',x,y,z),[g],post(x,z,.12,y+5.5))
      keep(q,t.lamps,[x+Math.sin(a),y+5.13,z+Math.cos(a)])
    }
  }
}
