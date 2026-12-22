// B892: the fishing jetty at Šnelli tiik, the hole in the ice in winter and, in spring, the
// shopping carts the melting ice gives back. The fishing itself is in city-fishing.js.
import {group,box,cyl,orb,batch,sign} from './art.js'
import {owns} from './venues.js'
import {now} from './season.js'
import {surfaceOf} from './streets.js'
import {rise} from './water-rules.js'
import {jetty,size,float,carts} from './fish-rules.js'

function cart(g){
  const steel=0xaab4bd
  box(g,steel,0,.55,0,.5,.03,.8);for(const s of [-1,1]){for(const y of [.68,.82,.96])box(g,steel,s*.26,y,0,.02,.02,.84);for(let i=-2;i<=2;i++)box(g,steel,s*.26,.76,i*.18,.02,.44,.02)}
  for(const s of [-1,1])for(const y of [.68,.82,.96])box(g,steel,0,y,s*.42,.52,.02,.02)
  box(g,0xd2473d,0,1.06,.5,.56,.05,.05);for(const s of [-1,1])for(const z of [-.34,.34]){box(g,steel,s*.2,.3,z,.03,.5,.03);const c=cyl(g,0x23262c,s*.2,.07,z,.14,.05,.14);c.rotation.z=Math.PI/2}
}
export function pier(t,solid){
  if(now.season==='spring')for(const [i,[x,z,a]] of carts.entries())if(owns(t.x,t.z,x,z)){
    const g=group(t.g,x,surfaceOf(t,x,z)-rise-.12,z,a);g.rotation.set(i%2?.5:-.35,a,i%3?.4:-.5);cart(g);batch(g)
  }
  if(!owns(t.x,t.z,jetty.x,jetty.z))return
  const shore=jetty.world(0,-size.d/2),y=Math.max(t.height(shore.x,shore.z),t.height(jetty.x,jetty.z))+.28,g=group(t.g,jetty.x,y,jetty.z,jetty.a)
  for(let i=0;i<13;i++)box(g,i%3?0x9a6f43:0x8a6139,0,-.05,-size.d/2+.25+i*.49,size.w,.1,.45)
  for(const s of [-1,1])for(const z of [-2.6,0,2.9])cyl(g,0x5f452c,s*(size.w/2-.08),-.3,z,.18,1.1,.18)
  // A bucket, a spare rod and the board with the rules.
  cyl(g,0x2f74c0,-.8,.16,1.9,.34,.32,.34);const rod=box(g,0x6b4a2c,.95,.5,1.4,.03,.03,2.4);rod.rotation.x=-.35
  for(const s of [-1,1])box(g,0x5f452c,-1.5+s*.75,.6,-3.5,.08,1.9,.08)
  if(now.season==='winter'){
    const q=jetty.local(float.x,float.z);cyl(g,0x0d3a4f,q.x,t.height(float.x,float.z)+.09-y,q.z,.8,.04,.8)
    for(let i=0;i<9;i++)orb(g,0xf4fbff,q.x+Math.cos(i*.7)*.5,t.height(float.x,float.z)+.12-y,q.z+Math.sin(i*.7)*.5,.2,.14,.2)
  }
  batch(g)
  sign(g,now.season==='winter'?'JÄÄAUK · KALAPÜÜK':'KALAPÜÜK',-1.5,1.35,-3.55,1.5,.36,'#1f3b5c','#ffffff').rotation.y=Math.PI
  const q=jetty.world(0,0);t.solids.push(solid(q.x,q.z,size.w,size.d,y,jetty.a));t.keep.push([q.x,q.z,4.5],[shore.x,shore.z,2.5])
}
