// B1067: what makes one eatery look unlike the next: the street stands that serve through a hatch, the
// thing on the roof or by the door, and the furniture of their rooms. shop-art.js calls these by shop id.
import {group,box,orb,cyl,sign,white} from './art.js'

const gold=0xffc83a
function crown(g,x,y,z,s){
  const c=group(g,x,y,z);c.scale.setScalar(s)
  cyl(c,gold,0,.2,0,1.5,.4,1.5);cyl(c,0xc8452f,0,.42,0,1.2,.1,1.2)
  for(let i=0;i<7;i++){
    const a=i/7*Math.PI*2,u=Math.cos(a)*.66,v=Math.sin(a)*.66
    const p=box(c,gold,u,.62,v,.3,.62,.12);p.rotation.y=-a+Math.PI/2
    orb(c,i%2?0x4fc3f7:0xe5484d,u,1.02,v,.2,.2,.2)
  }
  return c
}
// A folded, golden half-moon with a crimped edge, the straight fold below.
function pasty(g,x,y,z,s){
  const c=group(g,x,y,z);c.scale.setScalar(s)
  for(let i=0;i<5;i++){const h=i*.1+.05;box(c,i%2?0xe2a63f:0xeab252,0,h,0,2*Math.sqrt(.26-h*h),.105,.2-i*.02)}
  for(let i=0;i<11;i++){const a=i/10*Math.PI;orb(c,0xb9741f,Math.cos(a)*.5,Math.sin(a)*.5,0,.13,.13,.16)}
  for(const x of [-.2,.1])orb(c,0xb9741f,x,.2,.1,.14,.08,.04)
  return c
}

// Street stands. Local +z points to the customer, the hatch is at z -1. Each returns its solid size.
export const stands={
  // A small painted wooden hut with a pitched roof, a chimney with steam and a shelf to eat at.
  putka(g,s){
    const wide=3.2,deep=2.4,v=-1.1-deep/2
    box(g,s.wall,0,1.25,v,wide,2.5,deep)
    for(let i=0;i<8;i++)box(g,s.trim,-wide/2+.2+i*.4,1.25,-1.07,.05,2.5,.03)
    for(const d of [-1,1]){const r=box(g,0x6d4a33,0,2.86,v+d*.68,wide+.5,.1,1.66);r.rotation.x=d*.5}
    for(const d of [-1,1])box(g,s.wall,d*(wide/2-.05),2.7,v,.08,.5,1.5)
    box(g,0x2b2320,0,1.5,-1.04,1.9,1,.05);box(g,0xffe2a0,0,1.5,-1.01,1.75,.85,.02)
    box(g,0x8a5a34,0,.95,-.85,2.3,.08,.5)
    const flap=box(g,s.trim,0,2.2,-.72,2.1,.06,.75);flap.rotation.x=.35
    sign(g,s.name.toUpperCase(),0,2.62,-.6,3,.46,s.bg,s.fg);sign(g,s.board,0,.5,-1.03,2.7,.28,'#fff6dc','#7d2d14')
    cyl(g,0x4a4f57,.95,3.35,v,.26,1,.26);cyl(g,0x33373d,.95,3.88,v,.4,.1,.4)
    for(let i=0;i<3;i++)orb(g,0xf4f7fa,.95+i*.16,4.1+i*.3,v-.1*i,.3+i*.13,.26+i*.1,.3+i*.13)
    for(let i=0;i<3;i++)pasty(g,-.6+i*.5,1,-.8,.4)
    // Two standing tables on the paving in front.
    for(const x of [-2.5,2.5]){cyl(g,0x8a5a34,x,1.05,-.2,.85,.06,.85);cyl(g,0x4a4f57,x,.52,-.2,.09,1.04,.09);cyl(g,0x4a4f57,x,.03,-.2,.5,.06,.5)
      const c=group(g,x+.15,1.08,-.1);cyl(c,0xe8f2f6,0,.09,0,.12,.18,.12);cyl(c,0xb5611e,0,.08,0,.1,.13,.1)}
    return {wide,deep,h:2.9}
  },
}
// The thing that tells the shop from afar; top is the roof of what it stands on.
export const marks={
  kunn(g,s){
    crown(g,0,3.55,-.95,.95)
    // A cardboard king's chair by the door to be photographed in.
    const c=group(g,2.15,0,.2)
    box(c,0x5a2a78,0,.5,0,.9,.12,.8);box(c,0x5a2a78,0,1.15,-.36,.9,1.4,.1);for(const d of [-1,1]){box(c,gold,d*.42,.72,0,.1,.1,.8);box(c,gold,d*.42,.36,.3,.1,.72,.1)}
    crown(c,0,1.85,-.36,.34)
  },
  putka(g){const p=pasty(g,-.35,3.12,-1.6,1.7);p.rotation.z=.12},
}
// Furniture that only this shop has; w.wall(x,z,w,d,h,colour) also blocks the way.
export const interiors={
  kunn(w,s){
    const g=w.root
    crown(g,-4.1,2.8,-4.7,.6);crown(g,4.1,2.8,-4.7,.6)
    // A throne on a red carpet in the middle, booths along the walls.
    box(g,0xa3242f,0,.02,.6,1.5,.03,5.4)
    for(const x of [-4.3,4.3])for(const z of [-.8,2.2]){
      w.wall(x,z,1.3,.8,.75,0xe9d6a8)
      for(const d of [-1,1])w.wall(x,z+d*.95,1.3,.5,1.05,0x5a2a78)
      cyl(g,white,x,.78,z,.4,.03,.4);cyl(g,gold,x,.86,z,.24,.14,.24);orb(g,0xc98a3a,x,.94,z,.24,.14,.24)
    }
  },
}
