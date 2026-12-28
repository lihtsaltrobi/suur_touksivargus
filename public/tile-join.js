// B1708: the standing cars of a style (parked-cars.js) and the far trees of a species (grove.js) were an instanced draw
// on every tile. All the tiles' go into one mesh now: the tiles keep theirs, which hold where each thing stands and are
// changed as before (a car driven off, a tree seen through), and just before the picture is drawn (unseen.js) those in
// the shared mesh are left out of it and the shared mesh is drawn instead. It is filled only when something else comes
// into the picture or something changes (tile-join-rules.js); a change sends only its own stretch to the graphics card.
// Not a BatchedMesh: on Direct3D its multi-draw is a loop of draws, one a car, dearer than a draw a tile (measured),
// and it would need shader programs of its own.
import * as T from './vendor/three.module.min.js'
import {margin,room,due} from './tile-join-rules.js'
import {Wide} from './keep-rules.js'

const PILE=64
const wide=Object.fromEntries(Object.keys(margin).map(k=>[k,[new T.Frustum(),new Wide()]]))
// The per-instance numbers of a mesh: its places and colours, and what its shape carries for each instance (standFade).
const lists=o=>[o.instanceMatrix,o.instanceColor,...Object.values(o.geometry.attributes).filter(a=>a.isInstancedBufferAttribute)]
const version=o=>{
  let v=o.instanceMatrix.version+o.instanceColor.version
  for(const k in o.geometry.attributes){const a=o.geometry.attributes[k];if(a.isInstancedBufferAttribute)v+=a.version}
  return v
}
// B1982: the same of a part in the mesh (e, its record there), asked in every picture: which lists are its own is looked up once.
function same(e,o){
  if(e.shape!==o.geometry||e.places!==o.instanceMatrix||e.colours!==o.instanceColor){e.shape=o.geometry;e.places=o.instanceMatrix;e.colours=o.instanceColor;e.lists=lists(o)}
  let v=0;const all=e.lists
  for(let i=0;i<all.length;i++)v+=all[i].version
  return v===e.version
}
export function tileJoin(){
  const group=new T.Group(),sets=new Map(),stats={fills:0,patches:0,parts:0}
  group.name='joined tiles'
  // A part's things from place `from` on, into the shared mesh.
  function copy(set,o,from){
    const to=lists(set.mesh)
    lists(o).forEach((a,k)=>{
      const n=a.itemSize,b=to[k]
      b.array.set(a.array.subarray(0,o.count*n),from*n)
      // (While the mesh is beside the picture (boxes.js) nothing is sent and the stretches pile up: then all of it goes.)
      if(b.updateRanges.length>=PILE){b.clearUpdateRanges();b.addUpdateRange(0,b.array.length)}
      else b.addUpdateRange(from*n,o.count*n)
      b.needsUpdate=true
    })
  }
  // The shared mesh with room for n, like the part o.
  function make(set,o,n){
    if(set.mesh){set.mesh.removeFromParent();set.mesh.geometry.dispose();set.mesh.dispose()}
    const size=room(n),geo=o.geometry.clone()
    for(const [name,a] of Object.entries(geo.attributes))if(a.isInstancedBufferAttribute)
      geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(size*a.itemSize),a.itemSize).setUsage(T.DynamicDrawUsage))
    const mesh=set.mesh=new T.InstancedMesh(geo,o.material,size)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage)
    mesh.name=o.name;mesh.castShadow=false;mesh.receiveShadow=o.receiveShadow;mesh.frustumCulled=false;mesh.userData.byBox=true;mesh.visible=false
    mesh.matrixAutoUpdate=false // at the origin, as the tiles' own
    if(o.userData.farShadow){mesh.userData.farShadow=true;mesh.customDepthMaterial=o.customDepthMaterial}
    for(const a of lists(mesh))a.ranged=true // (effect-view.js sendUsed)
    set.size=size;group.add(mesh)
  }
  function fill(set,wide){
    const held=set.held
    held.clear();let n=0
    for(const {o} of set.parts)if(o.visible&&wide.intersectsObject(o)){held.set(o,{from:n,count:o.count,version:version(o)});n+=o.count}
    stats.fills++
    if(!n){if(set.mesh)set.mesh.count=0;return}
    const anew=!set.mesh||set.size<n
    if(anew)make(set,held.keys().next().value,n)
    for(const a of lists(set.mesh))a.clearUpdateRanges()
    for(const [o,e] of held)copy(set,o,e.from)
    if(anew)for(const a of lists(set.mesh))a.clearUpdateRanges() // a new one goes whole
    set.mesh.count=n
  }
  return {group,sets,stats,
    // B2127: the shared mesh of a shape no tile has any more (a car's body that is let go).
    drop(shape){const set=sets.get(shape);if(!set)return;set.mesh?.removeFromParent();set.mesh?.geometry.dispose();set.mesh?.dispose();sets.delete(shape)},
    // A frame's parts: every tile's mesh o of this kind ('cars', 'trees') and shape that may be drawn by the shared one.
    offer(kind,shape,o){
      let set=sets.get(shape)
      if(!set)sets.set(shape,set={kind,parts:[],spare:[],held:new Map(),mesh:null,size:0})
      const q=set.spare.pop()||{}
      q.o=o;set.parts.push(q)
    },
    // Before the picture: hides the parts the shared meshes stand for (onto hidden, to be shown again after it) and
    // shows those (onto shown, to be hidden).
    draw(view,hidden,shown){
      // (With room for the pictures after this one: keep-rules.js.)
      const kind=view.isWide?1:0
      for(const k in wide){wide[k][kind].copy(view);for(const side of wide[k][kind].planes)side.constant+=margin[k]}
      stats.parts=0
      for(const set of sets.values()){
        const {parts,held}=set;let any=false
        for(const q of parts){
          const e=held.get(q.o),see=!any||!e // whether it is in the picture: all that is not in the mesh, one that is
          q.in=!!e;q.count=!!e&&e.count!==q.o.count;q.changed=!!e&&!same(e,q.o)
          q.seen=see&&q.o.visible&&view.intersectsObject(q.o);any||=q.seen
        }
        const what=due(parts,held.size)
        if(what==='fill')fill(set,wide[set.kind][kind])
        // With none of them in the picture three.js leaves the parts out by itself; the trees still cast far shadows.
        const on=!!set.mesh?.count&&(any||!!set.mesh.userData.farShadow)
        if(on&&what==='patch'){
          stats.patches++
          for(const q of parts)if(q.changed){const e=held.get(q.o);copy(set,q.o,e.from);e.version=version(q.o)}
        }
        if(on){
          for(const o of held.keys())if(o.visible){o.visible=false;hidden.push(o)}
          set.mesh.visible=true;shown.push(set.mesh);stats.parts+=held.size
        }
        // The records go round; the parts themselves are not kept past the picture, only by the mesh they are in.
        while(parts.length){const q=parts.pop();q.o=null;set.spare.push(q)}
      }
    }
  }
}
