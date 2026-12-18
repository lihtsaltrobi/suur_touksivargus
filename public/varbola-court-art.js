// B1486: the basketball court on the lawn by the Varbola school, after Karl's photo: two green steel posts with
// white boards at the ends of a grey gravel strip, a small football goal on the grass in front, a little green bin
// at the strip's edge and a plank bench beside it. B1487: the two cars on the verge of the school road. Built by the
// tile that holds the court, boxes batched; Kaarel, Andrus and the ball are in varbola-court.js.
import {group,box,cyl,batch} from './art.js'
import {floors} from './clearings.js'
import {solid} from './city.js'
import {frame,world,strip,posts,rimHeight,rimR,reachOut,goal,bin,bench,clear,owns,cars,parked} from './varbola-court-rules.js'

const green=0x2f6b3a,white=0xf2f2ee,gravel=0x8e8f89,orange=0xd8551f,wood=0x8a6440,iron=0x2b2f33
floors.push(t=>{
  if(!owns(t))return
  t.keep.push(clear)
  // Cars first: they stand on their own, also while the houses of the tile are on their way.
  for(const c of cars){t.rides.push(parked(c));t.keep.push([c.x,c.z,3.2])}
  const base=t.height(frame.x,frame.z),g=group(t.g,frame.x,base,frame.z,frame.a)
  const y=(u,v)=>{const q=world(u,v);return t.height(q.x,q.z)-base}
  const put=(u,v,w,d,top)=>{const q=world(u,v);t.solids.push(solid(q.x,q.z,w,d,base+top,frame.a))}
  // The strip in short lengths, so it lies on the lawn however the ground falls.
  const n=8,len=(strip.u1-strip.u0)/n
  for(let i=0;i<n;i++){const u=strip.u0+len*(i+.5);box(g,gravel,u,y(u,0)+.02,0,len+.02,.06,strip.v1-strip.v0)}
  for(const u0 of posts){
    const s=Math.sign(-u0),yb=y(u0,0),rimU=u0+s*reachOut
    cyl(g,green,u0,yb+1.7,0,.13,3.4,.13)
    box(g,green,u0+s*.32,yb+3.3,0,.7,.08,.08)
    box(g,green,u0+s*.3,yb+2.95,0,.6,.06,.06).rotation.z=s*.5
    // The board facing the court with its red square, the orange ring and a short white net under it.
    const bu=rimU-s*(rimR+.16)
    box(g,white,bu,yb+rimHeight+.32,0,.04,.9,1.2)
    box(g,orange,bu+s*.025,yb+rimHeight+.25,0,.01,.04,.5);for(const d of [-1,1])box(g,orange,bu+s*.025,yb+rimHeight+.43,d*.23,.01,.4,.04)
    box(g,orange,bu+s*.025,yb+rimHeight+.61,0,.01,.04,.5)
    box(g,orange,bu+s*.08,yb+rimHeight,0,.12,.03,.05)
    for(let i=0;i<12;i++){
      const a=i/12*Math.PI*2,u=rimU+Math.cos(a)*rimR,v=Math.sin(a)*rimR
      box(g,orange,u,yb+rimHeight,v,.03,.025,.13).rotation.y=-a
      const net=box(g,white,rimU+Math.cos(a)*rimR*.8,yb+rimHeight-.2,Math.sin(a)*rimR*.8,.012,.4,.012);net.rotation.set(Math.sin(a)*.25,0,-Math.cos(a)*.25)
    }
    put(u0,0,.3,.3,3.4)
  }
  // The small goal, its mouth to the south; the net behind it drawn as a few thin grey strings, so it shows through.
  {
    const {u,v,w,h,d}=goal,yb=y(u,v),net=0xd6dadc
    for(const s of [-1,1]){
      cyl(g,white,u+s*w/2,yb+h/2,v,.05,h,.05)
      box(g,white,u+s*w/2,yb+.02,v-d/2,.04,.04,d)
      box(g,white,u+s*w/2,yb+h/2,v-d,.03,h,.03)
      for(const k of [1,2])box(g,net,u+s*w/2,yb+h*k/3,v-d/2,.012,.012,d)
    }
    box(g,white,u,yb+h,v,w+.05,.05,.05)
    for(const k of [0,1])box(g,white,u,yb+h*k+.02,v-d,w,.03,.03)
    for(let i=1;i<6;i++)box(g,net,u-w/2+w*i/6,yb+h/2,v-d,.012,h,.012)
    for(const k of [1,2])box(g,net,u,yb+h*k/3,v-d,w,.012,.012)
    for(let i=1;i<6;i++)box(g,net,u-w/2+w*i/6,yb+h,v-d/2,.012,.012,d)
    put(u,v-d/2,w+.1,d+.1,h)
  }
  // The little bin on its post, a lid on top.
  {
    const yb=y(bin.u,bin.v)
    cyl(g,iron,bin.u,yb+.35,bin.v,.06,.7,.06)
    cyl(g,green,bin.u,yb+.62,bin.v,.42,.52,.42)
    cyl(g,0x1f4a28,bin.u,yb+.9,bin.v,.44,.06,.44)
    put(bin.u,bin.v,.45,.45,.92)
  }
  // The bench: three planks on two iron frames, a backrest behind (+v), seen sitting it looks over the strip.
  {
    const {u,v,w,h}=bench,yb=y(u,v)
    for(const s of [-1,1]){box(g,iron,u+s*(w/2-.15),yb+h/2,v,.06,h,.42);box(g,iron,u+s*(w/2-.15),yb+.72,v+.24,.06,.6,.05).rotation.x=-.18}
    for(let i=0;i<3;i++)box(g,wood,u,yb+h,v-.14+i*.14,w,.04,.12)
    for(let i=0;i<2;i++)box(g,wood,u,yb+.66+i*.18,v+.25+i*.035,w,.12,.03).rotation.x=-.18
    put(u,v,w,.5,h)
  }
  batch(g)
})
