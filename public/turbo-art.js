// B1273: the Turbo 62 bays (turbo-rules.js), built by the tile that holds each: a dark pad with yellow edge lines, two
// green posts and a beam with the TURBO 62 sign to both sides, as the old bay by the office had. The posts stop a car.
import {box,group,sign} from './art.js'
import {floors} from './clearings.js'
import {solid} from './city.js'
import {bays,pad,owns,world} from './turbo-rules.js'

floors.push(t=>{
  for(const b of bays){
    if(!owns(t,b))continue
    t.keep.push([b.x,b.z,pad.d/2+2])
    const base=t.height(b.x,b.z),g=group(t.g,b.x,base,b.z,b.a)
    box(g,0x344452,0,.05,0,pad.w,.11,pad.d)
    for(const s of [-1,1]){
      box(g,0xffc635,s*pad.post,.12,0,.16,.03,pad.d-.4)
      box(g,0x20696d,s*pad.post,pad.h/2,0,.27,pad.h,.3)
      const q=world(b,s*pad.post,0);t.solids.push(solid(q.x,q.z,.3,.35,base+pad.h,b.a))
    }
    box(g,0x163346,0,pad.h,0,pad.w+.1,.4,3.2)
    sign(g,'TURBO 62',0,pad.h-.13,1.64,4.1,.96,'#12605a','#ffda52')
    sign(g,'TURBO 62',0,pad.h-.13,-1.64,4.1,.96,'#12605a','#ffda52').rotation.y=Math.PI
  }
})
