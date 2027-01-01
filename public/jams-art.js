// B1192: the traffic lights of a tile's busy junctions (jams-rules.js stopLines): a pole on the kerb at each arm's stop
// line with a three-lamp head towards the cars, and the walk heads at the crossings. B1704: one mesh for all the poles
// and heads of a tile, which never change, and one instanced mesh for all its lamps, instead of three each for the cars'
// and the walkers' lights; a lamp is lit by its instance colour (jams.js shows()).
// B1825: with the models of Blender the poles and heads are part of the tile's street furniture (street-model.js).
import {T,group} from './art.js'
import {modelled,place} from './street-model.js'
import {glassLamp} from './light-kit.js'
import {GLASSES} from './light-kit-rules.js'

const poleGeo=new T.CylinderGeometry(.07,.08,3.3,6).translate(0,1.65,0)
const headGeo=new T.BoxGeometry(.34,1.02,.26).translate(0,3.05,0)
const lampGeo=new T.BoxGeometry() // each lamp has its size in its matrix
// B1825: a round lens on the front of the same box, a little wider, which leaves the housing's rim round it.
const lensGeo=new T.CircleGeometry(.6,10).translate(0,0,.5)
const dark=new T.MeshStandardMaterial({color:0x22252a,roughness:.7})
const glow=modelled()?glassLamp(new T.MeshBasicMaterial({color:0xffffff}),'signal',{look:GLASSES.dots,round:.6}):new T.MeshBasicMaterial({color:0xffffff}) // B2410: light diodes behind a lens
// Top to bottom: red, amber, green, as [lit, unlit].
const colours=[[0xff2a1a,0x3a0c08],[0xffb31a,0x3a2a08],[0x2aff6a,0x08361a]].map(p=>p.map(c=>new T.Color(c)))
const lit={red:[1,0,0],amber:[0,1,0],green:[0,0,1],flash:[0,1,0],dark:[0,0,0]} // B1190: flash is the lit half of the night's amber
// B1262: for their reflections on a wet road (wet-reflect.js): the lit colour of each lamp, top to bottom, and which
// are lit in each state.
export const signalLamps={colours:colours.map(c=>c[0]),lit}
const m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),size=new T.Vector3(),up=new T.Vector3(0,1,0)
// The poles with their heads at their places ([{matrix, shapes}]) as one shape.
// B1808: each light o gets its own stretch of the shape as its plate, corners and faces, so things.js can take it out.
function planted(list){
  const pos=[],way=[],index=[],turn=new T.Matrix3()
  for(const {o,matrix,shapes} of list){
    const from=pos.length/3,face=index.length
    turn.getNormalMatrix(matrix)
    for(const {index:own,attributes:{position,normal}} of shapes){
      const base=pos.length/3
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i).applyMatrix4(matrix);pos.push(v.x,v.y,v.z)
        v.fromBufferAttribute(normal,i).applyMatrix3(turn);way.push(v.x,v.y,v.z)
      }
      for(let i=0;i<own.count;i++)index.push(base+own.getX(i))
    }
    o.plate={mesh:null,from,count:pos.length/3-from,faces:[face,index.length-face]}
  }
  const geo=new T.BufferGeometry();geo.setIndex(index)
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(way,3))
  return geo
}

// Builds the tile's lights into g; ground(x, z) the height there. Each arm and each walk head gets .lamps {mesh, at}
// for shows() and showWalk(), with unlit the colours of its lamps when they are off (B1808), and .plate (planted()).
export function lightArt(g,signals,ground){
  const arms=signals.flatMap(s=>s.arms.filter(a=>a.pole&&!a.off)),walks=signals.flatMap(s=>s.walks||[]) // B1190: walks
  if(!arms.length&&!walks.length)return null
  const models=modelled(),lamps=new T.InstancedMesh(models?lensGeo:lampGeo,glow,arms.length*3+walks.length*2),poles=[];let at=0
  // One light at its place: lamps w × h × d metres on the face of the head (local +z), the top one at `top`, `step` apart.
  function plant(o,{x,z,a},name,shapes,colours,{w,h,d,top,step,out}){
    const y=ground(x,z)
    q.setFromAxisAngle(up,a)
    if(models)o.model=place(group(g,x,y,z,a),name)
    else poles.push({o,shapes,matrix:new T.Matrix4().compose(v.set(x,y,z),q,size.set(1,1,1))})
    o.lamps={mesh:lamps,at,unlit:colours.map(c=>c[1])};o.shown=null
    colours.forEach((c,k)=>{
      v.set(0,top-k*step,out).applyQuaternion(q).add({x,y,z})
      lamps.setMatrixAt(at,m.compose(v,q,size.set(w,h,d)));lamps.setColorAt(at++,c[1])
    })
  }
  for(const arm of arms)plant(arm,arm.pole,'signal',[poleGeo,headGeo],colours,{w:.22,h:.22,d:.05,top:3.37,step:.32,out:.14})
  for(const head of walks)plant(head,head,'walk',[postGeo,boxGeo],walkColours,{w:.2,h:.22,d:.04,top:2.6,step:.29,out:models?.14:.11})
  lamps.name='Valgusfoorid'
  if(models){g.add(lamps);return lamps}
  const posts=new T.Mesh(planted(poles),dark);posts.userData.tileGeometry=true
  for(const {o} of poles)o.plate.mesh=posts
  posts.name=lamps.name
  g.add(posts,lamps)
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
// two lamps, the red standing figure above the green walker, towards the other kerb; lit by showWalk().
const postGeo=new T.CylinderGeometry(.05,.06,2.2,6).translate(0,1.1,0)
const boxGeo=new T.BoxGeometry(.3,.62,.2).translate(0,2.45,0)
// Top: the standing figure, bottom: the walker, as [lit, unlit].
const walkColours=[[0xff3020,0x3a0c08],[0x40ff80,0x0a3a1a]].map(p=>p.map(c=>new T.Color(c)))
const walkLit={walk:[0,1],stop:[1,0],off:[0,0]}
// Shows 'walk', 'stop' or 'off' on a walk head, only when it changed.
export function showWalk(head,state){
  if(!head.lamps||head.shown===state)return
  head.shown=state
  const {mesh,at}=head.lamps,on=walkLit[state]
  for(let k=0;k<2;k++)mesh.setColorAt(at+k,walkColours[k][on[k]?0:1])
  mesh.instanceColor.needsUpdate=true
}
