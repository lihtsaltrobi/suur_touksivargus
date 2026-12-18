// B1192: the traffic lights of a tile's busy junctions (jams-rules.js stopLines): a pole on the kerb at each arm's stop
// line with a three-lamp head towards the cars. One instanced mesh each for the poles, the heads and the lamps of a
// tile, all of them on shared geometry and materials; a lamp is lit by its instance colour (jams.js shows()).
import {T} from './art.js'

const poleGeo=new T.CylinderGeometry(.07,.08,3.3,6).translate(0,1.65,0)
const headGeo=new T.BoxGeometry(.34,1.02,.26).translate(0,3.05,0)
const lampGeo=new T.BoxGeometry(.22,.22,.05)
const dark=new T.MeshStandardMaterial({color:0x22252a,roughness:.7})
const glow=new T.MeshBasicMaterial({color:0xffffff})
// Top to bottom: red, amber, green, as [lit, unlit].
const colours=[[0xff2a1a,0x3a0c08],[0xffb31a,0x3a2a08],[0x2aff6a,0x08361a]].map(p=>p.map(c=>new T.Color(c)))
const lit={red:[1,0,0],amber:[0,1,0],green:[0,0,1]}
const m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),one=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0)

// Builds the tile's lights into g; ground(x, z) the height there. Each arm gets .lamps {mesh, at} for shows().
export function lightArt(g,signals,ground){
  const arms=signals.flatMap(s=>s.arms.filter(a=>a.pole))
  if(!arms.length)return null
  const poles=new T.InstancedMesh(poleGeo,dark,arms.length),heads=new T.InstancedMesh(headGeo,dark,arms.length)
  const lamps=new T.InstancedMesh(lampGeo,glow,arms.length*3)
  arms.forEach((arm,i)=>{
    const {x,z,a}=arm.pole,y=ground(x,z)
    q.setFromAxisAngle(up,a)
    m.compose(v.set(x,y,z),q,one);poles.setMatrixAt(i,m);heads.setMatrixAt(i,m)
    for(let k=0;k<3;k++){
      // On the face of the head towards the cars (local +z).
      v.set(0,3.37-k*.32,.14).applyQuaternion(q).add({x,y,z})
      lamps.setMatrixAt(i*3+k,m.compose(v,q,one));lamps.setColorAt(i*3+k,colours[k][1])
    }
    arm.lamps={mesh:lamps,at:i*3};arm.shown=null
  })
  poles.name=heads.name=lamps.name='Valgusfoorid'
  for(const o of [poles,heads,lamps]){o.castShadow=false;o.receiveShadow=false;g.add(o)}
  return lamps
}
// Lights an arm's lamp for the phase ('red', 'amber' or 'green'), only when it changed.
export function shows(arm,state){
  if(!arm.lamps||arm.shown===state)return
  arm.shown=state
  const {mesh,at}=arm.lamps,on=lit[state]
  for(let k=0;k<3;k++)mesh.setColorAt(at+k,colours[k][on[k]?0:1])
  mesh.instanceColor.needsUpdate=true
}
