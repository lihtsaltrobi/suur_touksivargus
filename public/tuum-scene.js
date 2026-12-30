// tuum-scene.js (B2296, docs/tuum.md): the walk over what moves in the scene is the core's. Every thing below a mover has a row there with its
// ten numbers (tuum-places.js), its matrix and its matrix in the world; the matrices of three.js are windows on those rows, so everybody reads and
// writes them as before. Once a picture the core compares all the numbers with what the matrices were last made of, and makes anew what
// has moved and what hangs on it. Nobody goes through the objects any more: some 500 movers with 5400 parts, of which 75 are drawn.
// What stands (freeze.js) stays with JavaScript; of it only those that movers hang on directly have a row (WATCH), and the core notices by itself
// when one has another place in the world.
// Not in the core, walked by step() of freeze.js as before: a thing with an updateMatrixWorld of its own (a camera, a listener), a holder of
// crowds (put-away.js), one made before the places were (none should be), and all when the rows are full.
// Things come in at the beginning of a picture (settle), when all of them have their parts: unseen.js takes those away while it is drawn.
import {Matrix4,Object3D} from './vendor/three.module.min.js'
import {away,none} from './put-away.js'
import {TEN,hooks,installed,loose,loosePage,move,placed} from './tuum-places.js'
import {load} from './tuum.js'
export const wanted=installed

const AUTO=1,NEEDS=2,FOLLOWS=4,OWN=8,WATCH=16,HERE=128,ROWS=32768,LAG=4
const base=Object3D.prototype.updateMatrixWorld
let core=null,at=0,F,L,W,M,flags,state,parents // the core's rows
let plain=null,n=0,laid=true,turn=0 // plain: freeze.js's updateMatrix; laid: nothing has come or gone since the last scene_lay
const things=[],free=[],waiting=[],owners=new Map(),skins=new Set(),others=new Map(),extras=new Map()
export const stats={rows:0,watched:0,moved:0,others:0,full:0,moves:0}
export const live=()=>core!==null
// The core's rows, for its other parts (tuum-draws.js).
export const address=()=>at

function windows(){
  const row=(Kind,which,k)=>core.row(Kind,core.calls.scene_at(at,which),ROWS*k)
  F=row(Float64Array,0,TEN);L=row(Float64Array,1,16);W=row(Float64Array,2,16);M=row(Float64Array,6,TEN)
  flags=row(Uint8Array,3,1);state=row(Uint8Array,4,1);parents=row(Int32Array,5,1)
}
export async function start(given){
  if(!installed()||core)return false
  const c=given||await load();if(!c?.calls.scene_new)return false
  core=c
  // WebAssembly's memory must not move under the windows: taken once and given back, this much is there from the start.
  if(c.kind==='wasm'){const words=8<<20,room=c.calls.tuum_room(words);c.calls.tuum_free(room,words)}
  at=c.calls.scene_new(ROWS);windows()
  return true
}
// It moved all the same (it had to grow): every window is made anew.
function again(){
  stats.moves++;windows()
  for(let r=0;r<n;r++){const o=things[r];if(o)look(o,r)}
}
function look(o,r){
  o.matrixWorld.elements=W.subarray(r*16,r*16+16)
  if(flags[r]&WATCH)return
  o.matrix.elements=L.subarray(r*16,r*16+16)
  o.position.f=o.quaternion.f=o.scale.f=F
}
function take(o,flag,parent){
  const r=free.length?free.pop():n<ROWS?n++:-1
  if(r<0){stats.full++;return -1}
  things[r]=o;o.row=r;flags[r]=flag|HERE|NEEDS;state[r]=0;parents[r]=parent
  W.set(o.matrixWorld.elements,r*16);if(o.cored)hooks.rowed(o)
  if(flag&WATCH){L.fill(0,r*16,r*16+16);stats.watched++}else{M.fill(0,r*TEN,r*TEN+TEN);L.set(o.matrix.elements,r*16);move(o,F,r*TEN);stats.rows++}
  look(o,r);laid=false
  return r
}
// (A list of the kind three.js makes, quick-numbers.js.)
const own=m=>new Matrix4().copy(m).elements
function give(o){
  const r=o.row
  if(flags[r]&WATCH)stats.watched--
  else{const a=loose();move(o,loosePage(),a);o.matrix.elements=own(o.matrix);stats.rows--}
  o.matrixWorld.elements=own(o.matrixWorld)
  o.matrixWorldNeedsUpdate=true
  flags[r]=0;things[r]=undefined;free.push(r);o.row=-1;laid=false;if(o.cored)hooks.rowed(o)
  owners.delete(o);skins.delete(o)
}
const holds=o=>placed(o)&&!o.crowds&&(o.updateMatrixWorld===base||o.isSkinnedMesh)
function into(o,parent,top){
  if(o.row>=0){if(!(flags[o.row]&WATCH)){parents[o.row]=parent;laid=false;return}give(o)} // (one that stood and moves from now on)
  if(!holds(o)){others.set(o,parent);return}
  const itself=o.updateMatrix!==plain
  const r=take(o,(o.matrixAutoUpdate?AUTO:0)|(o.matrixWorldAutoUpdate?FOLLOWS:0)|(itself?OWN:0),parent)
  if(r<0){others.set(o,parent);return}
  if(itself&&o.matrixAutoUpdate)owners.set(o,top)
  if(o.isSkinnedMesh)skins.add(o)
  const list=away.get(o)||o.children
  if(list===none){waiting.push(o);return} // (never: settle() comes before they are taken away)
  for(let i=0;i<list.length;i++)into(list[i],r,top)
}
const topOf=o=>{while(o.parent&&o.parent.row>=0&&!(flags[o.parent.row]&WATCH))o=o.parent;return o}
// o has come into the scene, or was found to move there.
export function join(o){if(core)waiting.push(o)}
export function settle(){
  if(!core||!waiting.length)return
  const list=waiting.splice(0)
  for(let i=0;i<list.length;i++){
    const o=list[i],p=o.parent
    if(!p||o.row>=0&&!(flags[o.row]&WATCH))continue
    let r=p.row??-1
    if(r<0||flags[r]&WATCH){
      if(!o.matrixAutoUpdate)continue // something that stands, in something that stands
      if(!connected(p)||!holds(o))continue // (freeze.js walks it itself)
      if(r<0)r=take(p,WATCH,-1)
      if(r<0)continue
      into(o,r,o)
    }else into(o,r,topOf(o))
  }
}
let root=null
export const from=scene=>{root=scene}
const connected=o=>{for(;o;o=o.parent)if(o===root)return true;return false}
// o leaves the scene, with all that hangs on it: its numbers are its own again.
export function leave(o){
  if(!core)return
  if(o.row>=0)give(o);else if(others.delete(o)||o.matrixAutoUpdate)return
  const list=away.get(o)||o.children
  for(let i=0;i<list.length;i++)leave(list[i])
  const more=extras.get(o)
  if(more){extras.delete(o);for(const m of more)leave(m)}
}
// A stand-in that is drawn in the place of o's parts and hangs on it without being among them (animals.js).
export function standIn(o,m){
  if(!core||o.row<0||m.row>=0||flags[o.row]&WATCH)return
  into(m,o.row,o);const l=extras.get(o);if(l)l.push(m);else extras.set(o,[m])
}
// Its matrix was set by hand.
export function marked(o){if(o.row>=0)flags[o.row]|=NEEDS}
hooks.told=o=>{
  const r=o.row;if(flags[r]&WATCH)return
  flags[r]=o.matrixAutoUpdate?flags[r]|AUTO:flags[r]&~AUTO|NEEDS
  if(flags[r]&OWN){if(o.matrixAutoUpdate)owners.set(o,topOf(o));else owners.delete(o)}
}
// The walk of one picture. step: freeze.js's own, for what is not in the core. dozes(o): whether a mover is far out of the picture.
export function walk(step,dozes=()=>false){
  if(!F.length)again()
  turn++
  let i=0
  // A skirt goes by the legs beside it: asked for every picture, of those out of the picture every LAG-th time.
  for(const [o,top] of owners){
    if((turn+i++)%LAG&&!top.userData.far&&(top.children===none||dozes(top)))continue
    o.updateMatrix();flags[o.row]|=NEEDS
  }
  if(!laid){core.calls.scene_lay(at,n);laid=true}
  stats.moved=core.calls.scene_walk(at)
  for(const o of skins)if(state[o.row]&&o.bindMode==='attached')o.bindMatrixInverse.copy(o.matrixWorld).invert()
  for(const [o,r] of others)step(o,state[r]!==0)
  stats.others=others.size
}
export function init(own){plain=own}
// Whether it was made anew in the last walk.
export const moved=o=>state[o.row]!==0
// Whether all is as three.js would have it: every row's matrix in the world worked out by three.js's arithmetic from the numbers there are now.
// Right after a walk. names: the first few that are not.
export function check(T){
  const right=new Map(),names=[];let wrong=0,rows=0
  const world=r=>{
    let m=right.get(r);if(m)return m
    const o=things[r];m=new T.Matrix4()
    if(flags[r]&WATCH)m.fromArray(o.matrixWorld.elements)
    else{
      if(o.matrixAutoUpdate&&!(flags[r]&OWN))m.compose(o.position,o.quaternion,o.scale);else m.fromArray(o.matrix.elements)
      m.premultiply(world(parents[r]))
    }
    right.set(r,m);return m
  }
  for(let r=0;r<n;r++){
    const o=things[r];if(!o)continue
    rows++
    const m=world(r).elements,e=o.matrixWorld.elements;let ok=!!(flags[r]&WATCH)||o.parent!==null&&o.parent.row===parents[r]
    for(let k=0;k<16&&ok;k++)ok=m[k]===e[k]||!o.matrixWorldAutoUpdate
    if(!ok){wrong++;if(names.length<8)names.push((o.name||o.type)+' in '+(o.parent?.name||o.parent?.type)+' #'+r)}
  }
  return {rows,wrong,names,...stats}
}
