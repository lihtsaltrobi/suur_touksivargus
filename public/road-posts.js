// B1808: the posts by the road that were only drawn, so one drove and walked through them: the traffic lights and the
// walkers' lights (jams-art.js), the signs 611 at the zebras (crossing-signs.js) and the posts of the trolley wires
// (verges.js). Here each becomes a thing of its tile (thing-rules.js), as lamp posts and road signs are: solid by the
// tile's props, it stops a car or breaks (mass-rules.js), flies off for everyone and comes back later (things.js).
// Nothing more is drawn: a thing only knows its own part of the tile's shared meshes.
import {thing,stand,same} from './thing-rules.js'
import {post} from './props-rules.js'

// signs: the zebras' [{x, z, a}], drawn in that order by mesh; ground(x, z) the height there. One on the post of
// another traffic sign (road-signs.js), or right by it, falls with that.
export function roadPosts(t,signs,mesh,ground){lightPosts(t,ground);signPosts(t,signs,mesh,ground)}
// B1982: the lights apart: they are the page's, the rest may be put up in a worker (street-side.js).
export function lightPosts(t,ground){
  const light=(o,kind,{x,z},r,h)=>{
    if(!o.lamps)return
    const y=ground(x,z),q=o.thing=stand(t,thing(kind,x,y,z),o.model?[o.model]:[],post(x,z,r,y+h)),{mesh,at,unlit}=o.lamps
    if(!o.model)q.plate=o.plate // B1825: the model is the thing's own part until the tile is batched
    unlit.forEach((colour,k)=>q.parts.push({mesh,i:at+k,colour}))
  }
  for(const s of t.signals){
    for(const arm of s.arms)if(arm.pole)light(arm,'trafficLight',arm.pole,.09,3.56)
    for(const head of s.walks||[])light(head,'walkLight',head,.07,2.76)
  }
}
export function signPosts(t,signs,mesh,ground){
  signs.forEach(({x,z},i)=>{
    const y=ground(x,z),shared=t.things.find(q=>same(q,'sign',x,z))
    ;(shared||stand(t,thing('sign',x,y,z),[],post(x,z,.08,y+2.65))).parts.push({mesh,i,whole:true})
  })
  for(const {x,y,z,g} of t.wirePosts||[])stand(t,thing('wirePost',x,y,z),[g],post(x,z,.12,y+6.1))
  delete t.wirePosts
}
