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
const lit={red:[1,0,0],amber:[0,1,0],green:[0,0,1],flash:[0,1,0],dark:[0,0,0]} // B1190: flash is the lit half of the night's amber
// B1262: for their reflections on a wet road (wet-reflect.js): the lit colour of each lamp, top to bottom, and which
// are lit in each state.
export const signalLamps={colours:colours.map(c=>c[0]),lit}
const m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),one=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0)

// Builds the tile's lights into g; ground(x, z) the height there. Each arm gets .lamps {mesh, at} for shows().
export function lightArt(g,signals,ground){
  walkArt(g,signals,ground) // B1190: and the walk heads at the crossings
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
// Lights an arm's lamp for the phase ('red', 'amber', 'green', or at night 'flash' and 'dark'), only when it changed.
export function shows(arm,state){
  if(!arm.lamps||arm.shown===state)return
  arm.shown=state
  const {mesh,at}=arm.lamps,on=lit[state]
  for(let k=0;k<3;k++)mesh.setColorAt(at+k,colours[k][on[k]?0:1])
  mesh.instanceColor.needsUpdate=true
}

// B1190: the walk heads at the crossings (jams-rules.js stopLines walks): a thin post on the kerb with a small box of
// two lamps, the red standing figure above the green walker, towards the other kerb. One instanced mesh each for the
// posts, boxes and lamps of a tile; a lamp is lit by its instance colour (showWalk()).
const postGeo=new T.CylinderGeometry(.05,.06,2.2,6).translate(0,1.1,0)
const boxGeo=new T.BoxGeometry(.3,.62,.2).translate(0,2.45,0)
const figureGeo=new T.BoxGeometry(.2,.22,.04)
// Top: the standing figure, bottom: the walker, as [lit, unlit].
const walkColours=[[0xff3020,0x3a0c08],[0x40ff80,0x0a3a1a]].map(p=>p.map(c=>new T.Color(c)))
const walkLit={walk:[0,1],stop:[1,0],off:[0,0]}
export function walkArt(g,signals,ground){
  const heads=signals.flatMap(s=>s.walks||[])
  if(!heads.length)return null
  const posts=new T.InstancedMesh(postGeo,dark,heads.length),boxes=new T.InstancedMesh(boxGeo,dark,heads.length)
  const lamps=new T.InstancedMesh(figureGeo,glow,heads.length*2)
  heads.forEach((h,i)=>{
    const {x,z,a}=h,y=ground(x,z)
    q.setFromAxisAngle(up,a)
    m.compose(v.set(x,y,z),q,one);posts.setMatrixAt(i,m);boxes.setMatrixAt(i,m)
    for(let k=0;k<2;k++){
      v.set(0,2.6-k*.29,.11).applyQuaternion(q).add({x,y,z})
      lamps.setMatrixAt(i*2+k,m.compose(v,q,one));lamps.setColorAt(i*2+k,walkColours[k][1])
    }
    h.lamps={mesh:lamps,at:i*2};h.shown=null
  })
  posts.name=boxes.name=lamps.name='Jalakäijafoorid'
  for(const o of [posts,boxes,lamps]){o.castShadow=false;o.receiveShadow=false;g.add(o)}
  return lamps
}
// Shows 'walk', 'stop' or 'off' on a walk head, only when it changed.
export function showWalk(head,state){
  if(!head.lamps||head.shown===state)return
  head.shown=state
  const {mesh,at}=head.lamps,on=walkLit[state]
  for(let k=0;k<2;k++)mesh.setColorAt(at+k,walkColours[k][on[k]?0:1])
  mesh.instanceColor.needsUpdate=true
}
