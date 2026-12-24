// B1067: what makes one eatery look unlike the next: the street stands that serve through a hatch, the
// thing on the roof or by the door, and the furniture of their rooms. shop-art.js calls these by shop id.
import {group,box,orb,cyl,sign,white} from './art.js'
import {place} from './furniture-model.js'

const gold=0xffc83a
// B1464: also over the second Burgerikunn front on the Balti jaam waiting pavilion (balta.js).
export function crown(g,x,y,z,s){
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

// A glazed ring standing upright; r its radius.
function ring(g,x,y,z,r,glaze){
  const c=group(g,x,y,z)
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2,u=Math.cos(a)*r*.68,w=Math.sin(a)*r*.68;orb(c,0xe3a95b,u,w,0,r*.66,r*.66,r*.56);orb(c,glaze,u,w,r*.1,r*.54,r*.54,r*.48)}
  if(r>.5)for(let i=0;i<14;i++){const a=i*2.4,q=r*(.55+(i%3)*.12);const b=box(c,[0xffe14a,0x4bb8c4,0xffffff][i%3],Math.cos(a)*q,Math.sin(a)*q,r*.36,.13,.04,.04);b.rotation.z=i*1.3}
  return c
}
// A kringle: the rope starts low on the left, crosses in the middle, runs round the right loop, the belly
// and the left loop, crosses again and ends low on the right.
const rope=[[-.3,-.36],[0,0],[.3,.34],[.6,.24],[.6,-.12],[.34,-.42],[0,-.5],[-.34,-.42],[-.6,-.12],[-.6,.24],[-.3,.34],[0,0],[.3,-.36]]
function kringle(g,x,y,z,s){
  const c=group(g,x,y,z);c.scale.setScalar(s)
  const at=(i,k)=>rope[Math.max(0,Math.min(rope.length-1,i))][k]
  for(let i=0;i<rope.length-1;i++)for(let j=0;j<4;j++){
    const t=j/4,p=[0,1].map(k=>{const [a,b,d,e]=[-1,0,1,2].map(n=>at(i+n,k));return .5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t*t*t)})
    const thick=i>3&&i<8?.25:.19
    orb(c,0xb5702f,p[0],p[1],i<1||i>10?.06:0,thick,thick,thick*.9);if(j===0)orb(c,0xfff3dc,p[0],p[1],thick*.42,.07,.05,.04)
  }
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
    for(let i=0;i<3;i++)pasty(g,-.6+i*.5,1,-1,.3) // behind the wares one chooses among (shops.js)
    // Two standing tables on the paving in front.
    for(const x of [-2.5,2.5]){cyl(g,0x8a5a34,x,1.05,-.2,.85,.06,.85);cyl(g,0x4a4f57,x,.52,-.2,.09,1.04,.09);cyl(g,0x4a4f57,x,.03,-.2,.5,.06,.5)
      const c=group(g,x+.15,1.08,-.1);cyl(c,0xe8f2f6,0,.09,0,.12,.18,.12);cyl(c,0xb5611e,0,.08,0,.1,.13,.1)}
    return {wide,deep,h:2.9}
  },
  // B1068: a plank-sided goods wagon on rails, its sliding door pushed aside over the counter.
  wagon(g,s){
    const wide=7.6,deep=2.6,v=-1.1-deep/2
    for(const d of [-1,1]){box(g,0x6f6a66,0,.1,v+d*.75,wide+1.6,.12,.1)}
    for(let i=0;i<11;i++)box(g,0x5a4030,-wide/2-.4+i*.84,.03,v,.24,.08,2.5)
    for(const x of [-2.7,-1.8,1.8,2.7])for(const d of [-1,1]){const r=cyl(g,0x2b2f36,x,.5,v+d*.75,.72,.12,.72);r.rotation.x=Math.PI/2;const h=cyl(g,0x9aa4ad,x,.5,v+d*.83,.24,.06,.24);h.rotation.x=Math.PI/2}
    box(g,0x2b2f36,0,.86,v,wide+.3,.16,deep-.1)
    for(const d of [-1,1]){box(g,0x2b2f36,d*(wide/2+.3),.86,v,.34,.14,.2);cyl(g,0x9aa4ad,d*(wide/2+.5),.86,v-.6,.3,.08,.3).rotation.z=Math.PI/2;cyl(g,0x9aa4ad,d*(wide/2+.5),.86,v+.6,.3,.08,.3).rotation.z=Math.PI/2}
    box(g,s.wall,0,2.15,v,wide,2.45,deep)
    for(let i=0;i<19;i++)box(g,0x5f2420,-wide/2+.2+i*.4,2.15,-1.085,.035,2.4,.03)
    for(const x of [-wide/2+.08,-1.55,1.55,wide/2-.08])box(g,0x3a2320,x,2.15,-1.06,.12,2.45,.05)
    // A barrel roof of five slats with a stove pipe.
    for(let i=0;i<5;i++){const a=(i-2)*.36,r=box(g,0x4a4f57,0,2.98+Math.cos(a)*.52-.1,v+Math.sin(a)*1.75,wide+.35,.09,.68);r.rotation.x=a}
    cyl(g,0x33373d,-2.8,3.75,v,.2,.7,.2);orb(g,0xf4f7fa,-2.7,4.3,v,.4,.34,.4);orb(g,0xf4f7fa,-2.45,4.7,v-.1,.55,.45,.5)
    // The open door: a warm inside, the counter and a step up from the snow.
    box(g,0x2a1d18,0,2.05,-1.05,2.9,2,.04);box(g,0xffdf9a,0,2.15,-1.02,2.7,1.5,.02)
    for(let i=0;i<6;i++){const f=group(g,-1.1+i*.44,2.72,-.98);orb(f,0x8fa9ba,0,-.16,0,.1,.3,.06);orb(f,0xdfe7ec,0,-.03,0,.09,.08,.06);box(f,0xcab98a,0,.06,0,.02,.1,.02)}
    const door=box(g,0x8c3a33,2.75,2.1,-1,1.9,2.05,.08);for(const t of [-.7,.7])box(g,0x3a2320,2.75+t,2.1,-.95,.08,2.05,.04)
    door.name='Vaguni uks'
    box(g,0x8a5a34,0,1.22,-.82,2.9,.09,.56);box(g,0x6b4a2c,0,.22,-.35,2.4,.44,.5)
    sign(g,s.name.toUpperCase(),0,3.36,-.94,4.6,.6,s.bg,s.fg);s.board.split(' · ').forEach((t,i)=>sign(g,t,2.75,2.6-i*.46,-.9,1.5,.36,'#fff6dc','#5f2420'))
    s.line.toUpperCase().split(': ').forEach((t,i)=>sign(g,t,-2.6,2.5-i*.4,-1.02,1.75,.34,'#1f3d52','#ffe9b0'))
    return {wide,deep,h:3.5}
  },
  // A pink street van: round nose, striped awning, a giant ring turned to the yard and a string of lamps.
  truck(g,s){
    const wide=5.4,deep=2.2,v=-1.1-deep/2
    box(g,s.wall,.45,1.55,v,4.3,2.1,deep);box(g,s.trim,.45,.72,v,4.32,.42,deep+.02);box(g,0xfff4e0,.45,2.66,v,4.4,.14,deep+.1)
    box(g,s.wall,-2.1,1.1,v,1.1,1.2,deep-.1);orb(g,s.wall,-2.3,1.2,v,1.15,1.35,deep-.1)
    const shield=box(g,0x9fd3e6,-1.95,1.98,v,.08,.8,deep-.4);shield.rotation.z=-.35;box(g,s.wall,-1.75,2.4,v,.5,.12,deep-.1)
    for(const d of [-1,1]){orb(g,0xfff6c9,-2.82,1.05,v+d*.62,.18,.28,.28);box(g,0xd7dde2,-2.75,.62,v+d*.4,.14,.16,.9)}
    for(const x of [-1.75,1.7])for(const d of [-1,1]){const r=cyl(g,0x23272e,x,.42,v+d*(deep/2-.06),.84,.24,.84);r.rotation.x=Math.PI/2;const h=cyl(g,0xfff4e0,x,.42,v+d*(deep/2+.07),.4,.04,.4);h.rotation.x=Math.PI/2}
    box(g,0x3a2a30,.5,1.8,-1.07,2.7,1.05,.04);box(g,0xffe9b8,.5,1.8,-1.04,2.55,.9,.02);box(g,s.trim,.5,1.24,-.86,2.8,.08,.5)
    for(let i=0;i<5;i++)ring(g,-.5+i*.5,1.42,-.86,.17,i%2?0xf49ac1:0x8a4f24)
    const a=group(g,.5,2.5,-.62);a.rotation.x=.4
    for(let i=0;i<7;i++){box(a,s.stripes[i%2],-1.26+i*.42,0,0,.42,.05,1);orb(a,s.stripes[i%2],-1.26+i*.42,-.02,.5,.42,.16,.1)}
    sign(g,s.name.toUpperCase(),.45,.95,-1.02,3.6,.38,s.bg,s.fg);sign(g,s.board,-.05,.62,-1.07,2.5,.26,'#fff6dc','#a13a66')
    ring(g,1.1,3.62,v,.95,0xf49ac1)
    for(let i=0;i<9;i++){const u=i/8;orb(g,[0xffe14a,0x4bb8c4,0xf58fb0][i%3],-1.6+u*4.2,2.95-Math.sin(u*Math.PI)*.22,-.98,.1,.12,.1)}
    // A bench made of pallets and a bin.
    for(const y of [.14,.34])box(g,0xb88a55,3.9,y,-.6,1.7,.08,.6);for(const x of [3.2,3.9,4.6])box(g,0x9a6f40,x,.2,-.6,.1,.32,.6)
    cyl(g,0x3d5a5f,-3.6,.45,-.9,.5,.9,.5);cyl(g,0x2c4246,-3.6,.92,-.9,.54,.06,.54)
    return {wide,deep,h:2.8,bench:[3.9,-.6,.38,1.7]}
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
  raim(){},soorik(){}, // the wagon and the van speak for themselves
  kringel(g,s){
    kringle(g,0,4.25,-.9,1.15)
    // Two café tables and a blackboard on the yard side.
    for(const x of [-2.35,2.35]){
      cyl(g,0xf2e3c6,x,.74,.35,.75,.05,.75);cyl(g,0x3b2a20,x,.37,.35,.08,.72,.08);cyl(g,0x3b2a20,x,.03,.35,.45,.05,.45)
      for(const d of [-1,1]){box(g,0x7c9a6b,x+d*.62,.44,.35,.4,.06,.4);box(g,0x7c9a6b,x+d*.82,.72,.35,.05,.6,.4);box(g,0x3b2a20,x+d*.62,.22,.35,.06,.42,.06)}
      kringle(g,x,.84,.35,.16).rotation.x=-1.3
    }
    sign(g,'TÄNA: ROSINAKRINGEL €4',-1.65,.52,-.9,1.5,.2,'#23282c','#fff6dc')
  },
}
// Furniture that only this shop has; w.wall(x,z,w,d,h,colour) also blocks the way.
export const interiors={
  // B1389: the sauna's steam room: tiered benches along the left wall and the stove on the right.
  saun(w){
    const g=w.root,wood=0xc8955c,dark=0x8a5a32
    box(g,wood,-5.08,2,0,.06,3.9,10.6);box(g,wood,5.08,2,0,.06,3.9,10.6)
    for(const [h,x] of [[.45,-3.7],[.9,-4.4]]){box(g,wood,x,h,.5,.7,.1,5.6);box(g,dark,x+.33,h/2,.5,.06,h,5.6)}
    w.wall(-4,.5,1.6,5.6,.9,dark)
    box(g,0x3a3d42,4,.45,1.5,.9,.9,.9)
    for(let i=0;i<9;i++)box(g,[0x6d6a66,0x8c8882,0x55524f][i%3],4-.3+(i%3)*.3,.98,1.2+Math.floor(i/3)*.3,.26,.18,.26)
    box(g,0x6b4a2c,3.2,.35,2.6,.5,.4,.5);cyl(g,0x9e6a3a,3.2,.75,2.6,.05,.5,.05)
  },
  kunn(w,s){
    const g=w.root
    crown(g,-4.1,2.8,-4.7,.6);crown(g,4.1,2.8,-4.7,.6)
    // A throne on a red carpet in the middle, booths along the walls.
    box(g,0xa3242f,0,.02,.6,1.5,.03,5.4)
    for(const x of [-4.3,4.3])for(const z of [-.8,2.2]){
      w.wall(x,z,1.3,.8,.75,null);place(g,'cafetable',{x,z,scale:[.93,.985,.8],colours:{top:0xf3e3bd}})
      for(const d of [-1,1]){w.wall(x,z+d*.95,1.3,.5,1.05,null);place(g,'booth',{x,z:z+d*.95,a:d<0?0:Math.PI,colours:{base:0x2a1638,frame:0x4a2166,seat:0x7a3fa0,trim:gold}})}
      cyl(g,white,x,.78,z,.4,.03,.4);cyl(g,gold,x,.86,z,.24,.14,.24);orb(g,0xc98a3a,x,.94,z,.24,.14,.24)
    }
  },
  kringel(w,s){
    const g=w.root
    // Bread shelves behind the counter, an oven with a glow and one long table for the whole club.
    for(const y of [1.5,2])for(let i=0;i<6;i++)i%2?kringle(g,-4.4+i*.5,y+.14,-5,.22):place(g,'loaf',{x:-4.4+i*.5,y:y-.02,z:-5,a:1.2,scale:1.25})
    for(const y of [1.5,2])for(let i=0;i<3;i++)place(g,'board',{x:-4.15+i,y:y-.02,z:-5,scale:[1,1.6,.8],colours:{board:0xb98a55,rail:0x8a5a34}})
    w.wall(4.2,-4.7,1.6,1,2.1,0x6f4a3a);box(g,0x2a1d18,4.2,1.15,-4.17,1,.7,.04);box(g,0xff8a3a,4.2,1.1,-4.14,.8,.45,.02)
    w.wall(-3,.9,.95,4.6,.76,null);for(const d of [-1,1])w.wall(-3+d*.95,.9,.4,4.2,.45,null)
    for(const e of [-1,1]){
      place(g,'planktable',{x:-3,z:.9+e*1.15,scale:[1.19,.962,1.15]})
      for(const d of [-1,1])place(g,'plankbench',{x:-3+d*.95,z:.9+e*1.05,scale:[1.25,.957,1.105],colours:{top:0x7c9a6b}})
    }
    for(let i=0;i<4;i++){const z=-.8+i*1.15;cyl(g,white,-3,.78,z,.36,.03,.36);i%2?place(g,'mug',{x:-3,y:.79,z,scale:1.5,colours:{mug:0xe9dcc6}}):kringle(g,-3,.84,z,.17).rotation.x=-1.4}
    for(let i=0;i<4;i++){const z=-.8+i*1.15;cyl(g,0x23282c,-3,3.6,z,.03,.8,.03);orb(g,0xffe3a0,-3,3.15,z,.24,.24,.24)}
    kringle(g,0,2.6,5,.7).rotation.y=Math.PI
  },
}
