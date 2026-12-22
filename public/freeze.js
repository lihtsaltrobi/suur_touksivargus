// B1703: what of the city does not move keeps its matrices (freeze-rules.js). three.js r182 walks the whole scene
// every frame and recomposes every matrix whose matrixAutoUpdate is on, and below a recomposed one every world matrix
// too. A built tile's static group, the static feature groups, the scene and the city root and the holders of the
// moving things are frozen once: the walk still reaches what moves inside them, it just has nothing to do for them.
// A frozen object that is moved after all must call updateMatrix() (lift() below for a height), or be marked with
// moving() before its subtree is frozen. On a DEBUG server and with ?test a check every few seconds names a frozen
// object whose matrix no longer matches its position, rotation and scale, and window.test.frozen() counts them.
import {T} from './art.js'
import {onUi,onSetup,net,scene,testApi} from './game.js'
import {EVERY,NAMED,moved,freezes,checking,path} from './freeze-rules.js'
import {kept} from './still.js'

const frozen=new WeakSet(),movers=new WeakSet()
// Marks a mover inside a subtree that is frozen later: it and what hangs on it keep composing their matrices.
export function moving(o){movers.add(o);return o}
// Freezes a built subtree that does not move: its matrices are made once more now and kept from here on. What is
// added to it later composes its matrices as before.
export function freeze(root){
  root.updateMatrixWorld(true)
  const walk=o=>{
    if(movers.has(o))return
    if(freezes(o,false)){o.matrixAutoUpdate=false;frozen.add(o)}
    const list=o.children
    for(let i=0;i<list.length;i++)walk(list[i])
  }
  walk(root)
  return root
}
// Freezes one holder that stays put while what is inside it moves: the scene, the city root, a tile's dynamic group.
export function hold(o){
  o.updateMatrix();o.matrixAutoUpdate=false;frozen.add(o)
  return o
}
// Sets a frozen object's height, making its matrix again only when it changed (its world matrix follows on the walk).
export function lift(o,y){
  if(o.position.y===y)return
  o.position.y=y;o.updateMatrix()
}

// The dev check: every frozen object in the scene whose kept matrix differs from its position, rotation and scale.
// B1710: also the still parts of the figures (still.js).
const made=new T.Matrix4(),named=[],seen=new WeakSet()
let next=0,count=0,objects=0
function check(){
  objects=0
  scene?.traverse(o=>{
    if(!frozen.has(o)&&!kept.has(o)||o.matrixAutoUpdate)return
    objects++
    made.compose(o.position,o.quaternion,o.scale)
    if(seen.has(o)||!moved(o.matrix.elements,made.elements))return
    seen.add(o);count++
    if(named.length<NAMED){const at=path(o);named.push(at);console.warn('B1703: a frozen object moved without updateMatrix():',at,o)}
  })
  return {objects,moved:count,named:[...named]}
}
onUi(996,()=>{
  if(!checking(net?.debug,location.search))return
  const t=performance.now()
  if(t<next)return
  next=t+EVERY*1000;check()
})
testApi({frozen:check})

// B1837: three.js still walked all of the scene for each picture (some 2700 objects, 2000 of them frozen) only to find
// those few that move. They are listed now: each object that composes its matrix and hangs on nothing but kept ones is
// walked as before, the rest left alone. A kept object whose matrix is made again (updateMatrix) and anything added to
// a kept one have the whole scene walked once, as before, and the list made anew; so does every WHOLE-th picture, for
// what sets a kept matrix by itself without touched().
const live=[],walks={full:0,listed:0,live:0},WHOLE=16
let stale=true,left=0
export function touched(){stale=true}
const {updateMatrix,add}=T.Object3D.prototype
// Whether o hangs on kept ones alone up to the walked root: else its mover's own walk reaches it, or it is not shown yet.
let top=null
const apart=o=>{for(;o&&o!==top;o=o.parent)if(o.matrixAutoUpdate)return false;return !!o}
T.Object3D.prototype.updateMatrix=function(){updateMatrix.call(this);if(!this.matrixAutoUpdate&&!stale&&apart(this))stale=true}
T.Object3D.prototype.add=function(...list){if(!this.matrixAutoUpdate&&!stale&&apart(this))stale=true;return add.apply(this,list)}
function find(o){
  if(o.matrixAutoUpdate){live.push(o);return}
  const list=o.children
  for(let i=0;i<list.length;i++)find(list[i])
}
export function listed(root){
  const walk=root.updateMatrixWorld
  top=root
  root.updateMatrixWorld=function(force){
    if(force||stale||--left<=0||this.matrixAutoUpdate||this.matrixWorldNeedsUpdate){
      stale=false;left=WHOLE;walks.full++
      live.length=0;find(this);walks.live=live.length
      return walk.call(this,force)
    }
    walks.listed++
    for(let i=0;i<live.length;i++)live[i].updateMatrixWorld(false)
  }
  return root
}
onSetup(()=>listed(scene))
testApi({walks})
