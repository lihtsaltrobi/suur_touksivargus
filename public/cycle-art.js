// B1393: the bodies of the bicycle, the skateboard and the one-wheeled board. They face -z; y=0 is the road.
import {T,box,cyl,wheel,bodies,ink} from './art.js'
import {crank} from './cycle-rules.js'

const steel=0xb9c2ca,rubber=0x202228
// A tube between two points [x,y,z].
const up=new T.Vector3(0,1,0)
function tube(o,color,a,b,d){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),m=cyl(o,color,0,0,0,d,A.distanceTo(B),d)
  m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(up,B.sub(A).normalize());return m
}
const ring=new T.TorusGeometry(.315,.021,5,18)
bodies.Bike=(o,color)=>{
  const r=.34,front=-.56,rear=.5
  for(const z of [front,rear]){
    const hub=wheel(o,0,r,z,r,Math.PI/5,z<0),tyre=new T.Mesh(ring,new T.MeshStandardMaterial({color:rubber}));tyre.rotation.y=Math.PI/2;hub.add(tyre)
    cyl(hub,steel,0,0,0,.07,.09,.07).rotation.z=1.57
    for(let i=0;i<5;i++)box(hub,steel,0,0,0,.008,.61,.012).rotation.x=i*Math.PI/5
    // Mudguards.
    for(let i=0;i<4;i++){const a=-.15+i*.5;box(o,color,0,r+.365*Math.cos(a),z+.365*Math.sin(a),.07,.014,.2).rotation.x=a}
  }
  const c=[0,crank.y,crank.z],saddle=[0,.9,.22],head=[0,.86,-.36],low=[0,.72,-.4],axle=[0,r,rear]
  tube(o,color,c,saddle,.045);tube(o,color,saddle.map((v,i)=>i===1?.8:i===2?.18:v),head,.045);tube(o,color,c,low,.05);tube(o,color,head,low,.055)
  for(const d of [-1,1]){
    tube(o,color,[d*.05,r,rear],[d*.02,.8,.18],.022);tube(o,color,[d*.05,r,rear],[d*.03,crank.y,crank.z],.026);tube(o,steel,[d*.05,r,front],[d*.04,.72,-.41],.03)
    tube(o,steel,[0,1.07,-.34],[d*.25,1.1,-.27],.026);tube(o,ink,[d*.2,1.095,-.285],[d*.31,1.1,-.22],.042)
    tube(o,steel,[d*.06,.74,.7],[d*.05,r,rear],.014)
  }
  tube(o,steel,low,[0,1.07,-.34],.034);tube(o,steel,saddle,[0,.97,.235],.03)
  const sit=box(o,ink,0,.985,.25,.15,.05,.2);sit.rotation.x=.04;box(o,ink,0,.982,.1,.06,.045,.16)
  // The carrier, the lamp, the reflector, the bell and the stand.
  box(o,steel,0,.755,.58,.13,.016,.36);box(o,0xf6f1d8,0,.9,-.43,.08,.08,.06);box(o,0xe02c2c,0,.72,.78,.07,.05,.02);cyl(o,steel,-.13,1.12,-.31,.05,.03,.05);tube(o,steel,[.04,.3,.42],[.16,.02,.5],.018)
  // The cranks turn with the wheels, geared up.
  const gear=wheel(o,0,crank.y,crank.z,crank.radius,2*Math.PI);gear.userData.part.tell=true
  cyl(gear,steel,.045,0,0,.17,.012,.17).rotation.z=1.57
  for(const d of [-1,1]){box(gear,steel,d*.07,-d*crank.arm/2,0,.016,crank.arm,.026);box(gear,ink,d*.125,-d*crank.arm,0,.09,.022,.075)}
  box(o,ink,.05,crank.y+.07,.25,.008,.014,.5);box(o,ink,.05,crank.y-.04,.25,.008,.014,.5)
}
bodies.Skate=(o,color)=>{
  box(o,0x23262c,0,.128,0,.205,.012,.56);box(o,color,0,.116,0,.205,.014,.56)
  for(const d of [-1,1]){const t=box(o,0x23262c,0,.15,d*.338,.195,.012,.14);t.rotation.x=-d*.33;const u=box(o,color,0,.138,d*.338,.195,.014,.14);u.rotation.x=-d*.33
    box(o,steel,0,.08,d*.2,.14,.03,.05);for(const x of [-.085,.085])cyl(o,0xf3ead2,x,.03,d*.2,.06,.04,.06).rotation.z=1.57}
}
bodies.Solo=(o,color)=>{
  const hub=wheel(o,0,.145,0,.145,Math.PI/4);cyl(hub,rubber,0,0,0,.29,.17,.29).rotation.z=1.57;cyl(hub,steel,0,0,0,.15,.176,.15).rotation.z=1.57
  for(let i=0;i<4;i++)box(hub,0x3b3f47,0,0,0,.172,.292,.03).rotation.x=i*Math.PI/4
  for(const d of [-1,1]){
    box(o,0x23262c,0,.215,d*.265,.23,.014,.21);box(o,color,0,.185,d*.265,.235,.05,.215)
    box(o,color,0,.2,d*.4,.2,.03,.09).rotation.x=d*.35;box(o,d<0?0xf4f7ff:0xe22d2d,0,.185,d*.438,.15,.018,.02);box(o,steel,d*.112,.165,0,.016,.04,.62)
  }
  // A fender over the wheel.
  for(let i=-1;i<=1;i++)box(o,color,0,.145+.172*Math.cos(i*.55),.172*Math.sin(i*.55),.2,.012,.1).rotation.x=i*.55
}
