// B1448: the body of the quad bike. It faces -z; y=0 is the ground. B1822: it stands in when cycles.glb is missing.
import {box,cyl,wheel,bodies,ink} from './art.js'
import {axle} from './quad-rules.js'

const steel=0xb9c2ca,rubber=0x202228
bodies.Quad=(o,color)=>{
  const r=.3,[side,front,rear]=axle
  for(const z of [front,rear])for(const d of [-1,1]){
    const hub=wheel(o,d*side,r,z,r,Math.PI/8,z<0)
    cyl(hub,rubber,0,0,0,r*2-.05,.25,r*2-.05).rotation.z=1.57;cyl(hub,steel,d*.03,0,0,.27,.22,.27).rotation.z=1.57
    // Knobs across the tread.
    for(let i=0;i<8;i++){const a=i*Math.PI/4,b=box(hub,rubber,0,Math.cos(a)*(r-.02),Math.sin(a)*(r-.02),.24,.05,.09);b.rotation.x=a}
    box(o,ink,d*side*.55,r+.02,z,side*.8,.06,.07)
    // The shock absorber leans in to the frame.
    cyl(o,0xf0b429,d*.24,.52,z*.92,.06,.3,.06).rotation.z=d*.45
    // The mudguard: a flat top and two flaps.
    box(o,color,d*(side-.03),.7,z,.34,.05,.5);for(const f of [-1,1])box(o,color,d*(side-.03),.625,z+f*.31,.34,.05,.2).rotation.x=f*.85
  }
  // Frame, engine and footrests.
  box(o,ink,0,.4,0,.36,.2,1.3);box(o,0x4a4f58,0,.52,.06,.34,.22,.5);for(let i=0;i<3;i++)box(o,steel,0,.46+i*.06,.06,.36,.014,.44)
  for(const d of [-1,1]){box(o,ink,d*.36,.33,0,.3,.035,.62);box(o,ink,d*.5,.36,0,.03,.07,.62)}
  // Nose, tank and seat.
  box(o,color,0,.7,-.62,.42,.2,.62);const nose=box(o,color,0,.8,-.42,.34,.12,.4);nose.rotation.x=.35
  box(o,color,0,.78,-.1,.3,.2,.34);box(o,color,0,.68,.5,.4,.14,.7)
  box(o,ink,0,.825,.34,.3,.1,.72);box(o,ink,0,.86,.66,.3,.05,.1)
  // Bumper, lamps, the racks and the exhaust.
  box(o,ink,0,.5,-1,.56,.05,.05);for(const d of [-1,1]){box(o,ink,d*.2,.56,-.95,.04,.2,.05);box(o,0xf6f1d8,d*.16,.7,-.94,.13,.09,.03);box(o,0xe02c2c,d*.2,.7,.96,.12,.06,.03)}
  for(const [z,l] of [[-.66,.46],[.82,.42]]){for(let i=-2;i<=2;i++)box(o,ink,i*.16,.87,z,.03,.03,l);for(const f of [-1,1]){box(o,ink,0,.87,z+f*l/2,.72,.03,.03);box(o,ink,f*.3,.8,z,.03,.14,.03)}}
  cyl(o,steel,.27,.5,.72,.1,.42,.1).rotation.x=1.57
  // Handlebar with grips and a small shield.
  cyl(o,ink,0,.98,-.28,.05,.3,.05).rotation.x=.35;box(o,ink,0,1.12,-.22,.14,.08,.1)
  for(const d of [-1,1]){const bar=cyl(o,ink,d*.2,1.13,-.2,.035,.32,.035);bar.rotation.z=1.57;cyl(o,rubber,d*.38,1.14,-.17,.05,.13,.05).rotation.z=1.57}
}
