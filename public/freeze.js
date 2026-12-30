// B1703: what of the city does not move keeps its matrices (freeze-rules.js). three.js r182 walks the whole scene
// every frame and recomposes every matrix whose matrixAutoUpdate is on, and below a recomposed one every world matrix
// too. A built tile's static group, the static feature groups, the scene and the city root and the holders of the
// moving things are frozen once: the walk still reaches what moves inside them, it just has nothing to do for them.
// A frozen object that is moved after all must call updateMatrix() (lift() below for a height), or be marked with
// moving() before its subtree is frozen. On a DEBUG server and with ?test a check every few seconds names a frozen
// object whose matrix no longer matches its position, rotation and scale, and window.test.frozen() counts them.
import './quick-numbers.js'
import {T} from './art.js'
import {onUi,onSetup,net,scene,camera,testApi} from './game.js'
import {EVERY,NAMED,moved,freezes,checking,path} from './freeze-rules.js'
import {kept} from './still.js'
import {wake,asleep} from './draw-list-rules.js'
import {BELOW,RESTS} from './traffic-turns.js'
import {away,none} from './put-away.js'
import * as core from './tuum-scene.js'
import {late as due} from './build-steps.js'

const frozen=new WeakSet(),movers=new WeakSet()
// Marks a mover inside a subtree that is frozen later: it and what hangs on it keep composing their matrices.
export function moving(o){movers.add(o);return o}
// (Only one that hangs on kept ones: that is in draw-list.js's list as one thing.)
const comesToRest=o=>{if(o.parent&&o.matrixAutoUpdate&&apart(o.parent))layout.kept.push(o)}
// Freezes a built subtree that does not move: its matrices are made once more now and kept from here on. What is
// added to it later composes its matrices as before.
export function freeze(root){
  root.updateMatrixWorld(true)
  if(!movers.has(root))comesToRest(root)
  const walk=o=>{
    if(movers.has(o))return
    if(freezes(o,false)){o.matrixAutoUpdate=false;frozen.add(o)}
    const list=o.children
    for(let i=0;i<list.length;i++)walk(list[i])
  }
  walk(root)
  return root
}
// B1982: the same in steps, for a tile that is not shown yet: some 2000 things.
export function* freezing(root){
  root.updateWorldMatrix(false,false)
  if(movers.has(root))return root.updateMatrixWorld(true)
  for(const o of [...root.children]){
    if(due())yield
    freeze(o)
  }
  if(freezes(root,false)){comesToRest(root);root.matrixAutoUpdate=false;frozen.add(root)}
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
// B1674: below: which of them were off the map (traffic-turns.js) when last walked: those are walked every RESTS-th time.
// B1982: while tiles were built, and as long as a see-through ghost was about, the whole scene was walked for every picture, and
// else every WHOLEth picture took as much longer. Now what is new or made again (late) is walked by itself at once, and
// the look at all the rest (sweep) goes on a part at a time, so that it is round in WHOLE pictures.
let live=[],below=[],seats=[],placed=null,known=new Set() // known: what is in live
const WHOLE=16,MOST=500,late=[],joined=[] // joined: those that were put in: they had no place in the world before
// turned: goes up when a kept thing may have another place in the world.
export const walks={hide:true,full:0,listed:0,live:0,made:0,naps:0,rests:0,turned:0,late:0,sweeps:0,calm:0}
let stale=true
// o: the kept thing whose matrix was set by hand; without it the whole scene is walked.
export function touched(o){if(!o)stale=true;else if(!stale)soon(o)}
function soon(o,list=late){if(list.length<MOST)list.push(o);else stale=true}
// B1982: goes up when a thing changes its parent, so draw-list.js lays its list out anew. added: what was put into kept things since
// it looked last.
// kept: what was free to move when it came into the scene and is kept from now on: a tile, once it is built.
export const layout={version:0,added:[],kept:[]}
// Something that moves, far off and out of the picture (draw-list.js): it is placed itself, its parts now and then only.
// B1674: dozers: how many, so that nobody is asked when nobody dozes.
let dozers=0
export const sleep=(o,yes)=>spots.sleep(spotOf(o),yes)
// Likewise an actor so far off that unseen.js has put away (nothing of it is drawn). While it is, and while one dozes, its own place
// is made in every LAG-th picture: at a car's speed that is less than the metre draw-list.js allows for. Not of one whose stand-in is
// drawn (userData.far): that and its lamps (far-cars.js, lamps.js) go by its place.
const LAG=4
// It dozes no more: when it is given its parts back they are placed at once.
export const laze=(o,yes)=>spots.laze(spotOf(o),yes)
// B1982: what the picture's parts ask of every moving thing (the matrix walk, the sun's maps, the list of the picture: some 500 things,
// of which 50 to 100 are drawn), side by side in plain numbers. The walk writes them as it goes by each, right before the others ask, so
// that only what may be drawn is looked at itself: fetching a thing costs more than all that is worked out about it.
// at: the walk that wrote it last (now: the last one); home: the place in this table of what it hung on, -1 nothing (not that thing itself: a table that is never
// emptied held every tile that was ever taken down); gone: the picture unseen.js put it away in
// (turn; -turn: it casts no shadow either); lent: the picture in which the one mesh of all the tiles was drawn for it (tile-join.js); part: of the standing things (keep-rules.js), still: the choice of it that the thing is in,
// settled: and in a recording of webgpu-bundles.js that is played for it, listed: the last laying out of the list that had it. on: for a comparison in one page.
export const SEEN=1,KIDS=2,AWAY=4
const DOZES=1,LAZES=2
export const spots={on:true,now:1,turn:1,n:0,x:new Float64Array(2048),y:new Float64Array(2048),z:new Float64Array(2048),is:new Uint8Array(2048),rest:new Uint8Array(2048),at:new Int32Array(2048),gone:new Int32Array(2048),lent:new Int32Array(2048),still:new Int32Array(2048),settled:new Int32Array(2048),part:new Int32Array(2048),listed:new Int32Array(2048),core:new Uint8Array(2048),home:new Int32Array(2048),
  sleep(s,yes){const r=this.rest[s];if(yes!==((r&DOZES)!==0)){this.rest[s]=r^DOZES;dozers+=yes?1:-1}},
  laze(s,yes){this.sleep(s,false);this.rest[s]=yes?LAZES:0},
}
export function spotOf(o){
  if(o.spot!==undefined)return o.spot
  const s=o.spot=spots.n++
  if(s>=spots.is.length)for(const k of ['x','y','z','is','rest','at','gone','lent','still','settled','part','listed','home','core']){const was=spots[k];spots[k]=new was.constructor(was.length*2);spots[k].set(was)}
  spots.home[s]=-1
  return s
}
function write(o,s){
  const list=o.children,e=o.matrixWorld.elements
  spots.is[s]=(o.visible?SEEN:0)|(list.length?KIDS:0)|(list===none?AWAY:0)
  spots.x[s]=e[12];spots.y[s]=e[13];spots.z[s]=e[14]
  spots.home[s]=o.parent?spotOf(o.parent):-1
  spots.at[s]=spots.now
}
function nap(o){
  o.calm=0
  if(!o.parent)return // taken out of the city since the list was made
  if(o.updateMatrixWorld!==updateMatrixWorld){o.updateMatrixWorld(false);return}
  if(o.matrixAutoUpdate&&(o.updateMatrix!==plain||!stands(o))){o.updateMatrix();walks.made++}
  if(!o.matrixWorldNeedsUpdate)return
  if(o.matrixWorldAutoUpdate===true)o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix)
  o.matrixWorldNeedsUpdate=false
  // Its parts follow when they are next walked, by whichever walk.
  const list=o.children
  for(let i=0;i<list.length;i++)list[i].matrixWorldNeedsUpdate=true
}
const {updateMatrix,updateMatrixWorld,add,attach,remove}=T.Object3D.prototype
// Whether o hangs on kept ones alone up to the walked root: else its mover's own walk reaches it, or it is not shown yet.
let top=null
const inside=o=>{for(;o&&o!==top;o=o.parent);return !!o}
const apart=o=>{for(;o&&o!==top;o=o.parent)if(o.matrixAutoUpdate)return false;return !!o}
// B1837: of the things that may move (some 1200 in the centre: parked rides, sellers, boats, the traffic's holders) three
// in four stand still in any one picture, yet each had its matrix composed and its and all its parts' world matrices
// multiplied. A listed walk now compares the ten numbers the matrix was last made of (madeOf) and goes on from there only
// when one differs, or when something says so: updateMatrix(), matrixWorldNeedsUpdate, a new parent (add). Whoever takes
// an object's children away for a while and gives them back marks it (unseen.js). The whole walk stays three.js's own.
function note(o,k){
  const {position:p,quaternion:q,scale:s}=o
  k[0]=p.x;k[1]=p.y;k[2]=p.z;k[3]=q.x;k[4]=q.y;k[5]=q.z;k[6]=q.w;k[7]=s.x;k[8]=s.y;k[9]=s.z
}
function stands(o){
  const k=o.madeOf
  if(!k){o.madeOf=new Float64Array(10);return false}
  const {position:p,quaternion:q,scale:s}=o
  return k[0]===p.x&&k[1]===p.y&&k[2]===p.z&&k[3]===q.x&&k[4]===q.y&&k[5]===q.z&&k[6]===q.w&&k[7]===s.x&&k[8]===s.y&&k[9]===s.z
}
let changes=0,walking=false // changes: what has been found in another place, in all the walks so far
function step(o,force){
  // A camera, a skinned mesh: it does more on its walk.
  if(o.updateMatrixWorld!==updateMatrixWorld){changes++;o.updateMatrixWorld(force);return}
  // A skirt or a coat (person-art.js) makes its matrix from the legs, not from its own numbers: asked every time.
  if(o.matrixAutoUpdate&&(o.updateMatrix!==plain||!stands(o))){o.updateMatrix();walks.made++}
  if(o.matrixWorldNeedsUpdate||force){
    if(!force&&o.updateMatrix===plain)changes++ // a skirt changes with the legs beside it
    if(o.matrixWorldAutoUpdate===true){
      if(o.parent===null)o.matrixWorld.copy(o.matrix)
      else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix)
    }
    o.matrixWorldNeedsUpdate=false;force=true
  }
  const list=o.children
  for(let i=0;i<list.length;i++)step(list[i],force)
}
// B1982: a figure of some twenty parts that stands about has them all compared for each picture, 640 of 750 in a drive through the
// centre for nothing. One off the player's nose in which nothing has moved for CALM walks has only its own place looked at, its parts
// in every LOOK-th picture: a limb that begins to move there does so that much later, once. Whatever is put into it, made again
// or marked ends that at once (stir).
const CALM=8,LOOK=4,CLOSE=15
function calm(o,i){
  if(!(o.calm>=CALM)||i%LOOK===walks.listed%LOOK||o.matrixWorldNeedsUpdate||o.updateMatrixWorld!==updateMatrixWorld||o.updateMatrix!==plain||!stands(o))return false
  const e=o.matrixWorld.elements,c=camera?.position
  return !!c&&Math.abs(e[12]-c.x)+Math.abs(e[14]-c.z)>CLOSE
}
const stir=o=>{for(;o;o=o.parent)if(o.calm)o.calm=0}
T.Object3D.prototype.updateMatrix=function(){
  updateMatrix.call(this)
  if(this.row>=0)core.marked(this)
  if(!walking&&this.parent)stir(this)
  const k=this.madeOf
  if(k)note(this,k)
  if(!this.matrixAutoUpdate&&!stale&&late[late.length-1]!==this&&apart(this))soon(this)
}
const plain=T.Object3D.prototype.updateMatrix
core.init(plain)
// B1982: a branch marked as holding nothing that draws (gathered.js) may hold something now, and so may all it hangs on.
const bears=o=>{for(;o&&o.barren;o=o.parent)o.barren=false}
T.Object3D.prototype.attach=function(o){bears(this);attach.call(this,o);if(this.row>=0)core.join(o);return this}
// B2296: what leaves the scene has its numbers for itself again (tuum-scene.js).
T.Object3D.prototype.remove=function(...list){
  if(core.live())for(let i=0;i<list.length;i++)if(list[i]?.parent===this)core.leave(list[i])
  return remove.apply(this,list)
}
T.Object3D.prototype.add=function(...list){
  if(this.barren)bears(this)
  if(aside.has(this)){aside.delete(this);bears(this.parent);this.parent?.children.push(this)}
  const hung=!this.matrixAutoUpdate&&apart(this)
  if(!hung)stir(this)
  for(let i=0;i<list.length;i++){
    const o=list[i]
    if(!o?.isObject3D)continue
    o.matrixWorldNeedsUpdate=true
    if(this.row>=0)core.join(o)
    if(o.parent&&inside(o))layout.version++
    if(hung){if(layout.added.length<MOST)layout.added.push(o);else{layout.version++;layout.added.length=0}if(!stale)soon(o,joined)}
    if(o.parent&&aside.has(o))aside.delete(o) // it has a new parent, in the ordinary way
  }
  return add.apply(this,list)
}
// B1837: the holders whose parts have all gone into a tile's merged meshes (prims-art.js batch()): some 200 a tile, two
// thirds of all that was walked for each picture. They leave the list of their parent's children but keep the parent, so
// whoever kept one still finds its place in the world; the first thing put into one brings it back.
const aside=new WeakSet()
export function clearOut(g){
  const list=g.children,bare=o=>(o.type==='Group'||o.type==='Object3D')&&!o.children.length&&!o.name&&!o.matrixAutoUpdate&&!Object.keys(o.userData).length
  let n=0
  for(let i=0;i<list.length;i++){const o=list[i];if(bare(o))aside.add(o);else list[n++]=o}
  const gone=list.length-n
  list.length=n
  return gone
}
function find(o){
  if(o.matrixAutoUpdate){if(!known.has(o)){known.add(o);live.push(o);if(o.row<0)core.join(o)}if(stack.length&&!met.has(o)){met.add(o);found.push(o)}return}
  const list=away.get(o)||o.children
  for(let i=0;i<list.length;i++)find(list[i])
}
// One that was put in, made again or marked: it and what hangs on it follow, and what moves in it is listed.
function follow(list,had){
  walks.late+=list.length
  for(let i=0;i<list.length;i++){
    const o=list[i];if(!o.parent||!apart(o.parent))continue
    if(!o.matrixAutoUpdate){if(had&&o.matrixWorldNeedsUpdate)walks.turned++;step(o,false)}
    find(o)
  }
  list.length=0
}
// The look at the rest, for what set a kept matrix without a word, began or ended to move: stack holds what is still to be looked
// at, found what was found to move.
let found=[],met=new Set(),looked=0,size=0
const stack=[]
function begin(root){found=[];met.clear();stack.length=looked=0;for(let i=root.children.length;i--;)stack.push(root.children[i])}
function sweep(root){
  for(let n=Math.ceil(Math.max(size,WHOLE)/WHOLE);n--&&stack.length;){
    const o=stack.pop();looked++
    if(!o.parent)continue
    if(o.matrixAutoUpdate){if(!met.has(o)){met.add(o);found.push(o);if(o.row<0)core.join(o)}continue}
    if(o.matrixWorldNeedsUpdate||o.updateMatrixWorld!==updateMatrixWorld){if(o.matrixWorldNeedsUpdate)walks.turned++;step(o,false)}
    const list=away.get(o)||o.children
    for(let i=list.length;i--;)stack.push(list[i])
  }
  if(stack.length)return
  live=found;below=[];const was=known;known=met;met=was;size=looked;walks.live=live.length;walks.sweeps++;begin(root)
}
// B1982: one that is not shown (what is kept ready for a job, a mask, a season's fair) dozes too, when it is far off: near
// by something may be held at a hidden thing's hand.
function hidden(o){
  if(o.visible||!walks.hide)return false
  const e=o.matrixWorld.elements,c=camera?.position
  return !!c&&asleep(Math.hypot(e[12]-c.x,e[13]-c.y,e[14]-c.z))
}
const far=o=>dozers>0&&o.spot!==undefined&&(spots.rest[o.spot]&DOZES)!==0
export function listed(root){
  const walk=root.updateMatrixWorld
  top=root;stale=true;core.from(root)
  root.updateMatrixWorld=function(force){
    if(force||stale||this.matrixAutoUpdate||this.matrixWorldNeedsUpdate){
      stale=false;walks.full++;walks.turned++;spots.now++ // nothing is written on this walk, so nobody goes by the last one's
      live=[];below=[];known.clear();late.length=joined.length=stack.length=0;find(this);walks.live=live.length;size=Math.max(size,3000);begin(this)
      return walk.call(this,force)
    }
    walks.listed++;spots.now++
    if(joined.length)follow(joined,false)
    if(late.length)follow(late,true)
    sweep(this)
    walking=true
    const turn=walks.listed%wake,lag=walks.listed%LAG,round=walks.listed%RESTS
    if(placed!==live){placed=live;seats=live.map(spotOf)}else for(let i=seats.length;i<live.length;i++)seats.push(spotOf(live[i])) // what follow() found
    if(core.live())core.walk(step,far)
    for(let i=0;i<live.length;i++){
      const o=live[i]
      const s=seats[i]
      // (Out of the picture and where it was: only its number for this picture.)
      if(o.row>=0){if(!core.moved(o)&&spots.rest[s]&&walks.hide&&i%LAG!==lag)spots.at[s]=spots.now;else write(o,s);continue}
      if(below[i]&&i%RESTS!==round){if(spots.gone[s]===spots.turn&&spots.is[s]&AWAY)spots.at[s]=spots.now;else write(o,s);continue}
      if(i%wake!==turn){
        const off=walks.hide&&i%LAG!==lag
        // Put away for this picture too, and it was when it was written last: nothing of it is looked at.
        if(off&&spots.rest[s]&LAZES&&spots.gone[s]===spots.turn&&spots.is[s]&AWAY){walks.rests++;spots.at[s]=spots.now;continue}
        const naps=dozers&&(spots.rest[s]&DOZES)!==0||hidden(o)
        if(off&&(naps||spots.rest[s]&LAZES&&o.children===none)&&!o.userData.far){walks.rests++;write(o,s);continue}
        if(naps){walks.naps++;nap(o);below[i]=o.position.y<BELOW;write(o,s);continue}
      }
      if(calm(o,i)){walks.calm++;continue}
      const had=changes;step(o,false)
      if(o.children.length)o.calm=changes===had?(o.calm||0)+1:0
      below[i]=o.position.y<BELOW
      write(o,s)
    }
    walking=false
  }
  return root
}
onSetup(()=>listed(scene))
if(core.wanted())core.start().then(on=>{if(on)touched()}) // everything is looked for anew, and joins
testApi({walks,tuum:()=>core.check(T)})
