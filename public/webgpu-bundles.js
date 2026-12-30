// B1674: the standing city as recorded commands (WebGPU render bundles). three.js goes over every thing in the picture in every
// frame: is its material as it was, its buffers, its textures; then it sets each of them and draws. For a house that has not
// changed since the last frame the answers and the commands are the same. Here such things are drawn in one of four ways:
// - as three.js does it, while anything about them is new or changing;
// - followed: a thing three.js has drawn some times, that moves: its own numbers are sent and it is drawn, without the search for
//   what belongs to it and whether it still does;
// - straight: the commands without the questions, once nothing has changed for some frames;
// - recorded: those of one square of the city, once the same ones have been in the picture for some frames, are recorded
//   into one bundle, which is played back whole. The camera and the light are in the shared block (webgpu-commons.js), so
//   a recording holds from any place.
// Most changes show at once (another place, geometry, corners, material, number of instances). The rest is asked three.js's way for a
// sixteenth of them in each frame, and what keeps changing is left out for ever longer.
import {Frustum,Matrix3,Matrix4,Sphere} from './vendor/three.module.min.js'
import {ahead,orderOf} from './webgpu-ahead.js'
import {caster} from './shadow-rules.js'
import {OnKey,drawnTable} from './on-key.js'
export const SQUARE=80,TURNS=16,SETTLE=4,SAME=3,MOST=4096
export const AT_ONCE=4 // recordings made in one picture at the most
export const ROUND=32 // of what is played as it was, a part so small is asked in each picture
export const HIDES=5 // m: the radius from which a thing drawn by itself has its depth drawn beforehand

// What tells without asking three.js how a thing is to the last time: as it was (STANDS), the same thing at another place or with
// other instances or another part of its corners (MOVED), or another thing to draw (OTHER).
export const OTHER=0,MOVED=1,STANDS=2
export function stamp(s,o,material,geometry){
  // (Most have no instances: what is not there is looked for the longest.)
  const crowd=s.crowd??=o.isInstancedMesh===true,m=crowd?o.instanceMatrix:null,c=crowd?o.instanceColor:null,d=geometry.drawRange,p=geometry.attributes.position,x=geometry.index
  const e=o.matrixWorld.elements,at=s.at??=new Float64Array(16);let stood=true
  for(let i=0;i<16;i+=4)if(at[i]!==e[i]||at[i+1]!==e[i+1]||at[i+2]!==e[i+2]||at[i+3]!==e[i+3]){at[i]=e[i];at[i+1]=e[i+1];at[i+2]=e[i+2];at[i+3]=e[i+3];stood=false} // (its last row too: a car's lamps and wear lie there, car-shine.js)
  const same=s.material===material&&s.geometry===geometry&&s.version===material.version&&s.points===p&&s.index===x&&s.takes===o.receiveShadow
  if(!same){s.material=material;s.geometry=geometry;s.version=material.version;s.points=p;s.index=x;s.takes=o.receiveShadow}
  const still=stood&&s.count===o.count&&s.from===d.start&&s.range===d.count&&s.placed===(m?m.version:0)&&s.coloured===(c?c.version:0)&&s.pointed===p?.version&&s.indexed===x?.version
  s.only=!stood&&s.count===o.count&&s.from===d.start&&s.range===d.count&&s.placed===(m?m.version:0)&&s.coloured===(c?c.version:0)&&s.pointed===p?.version&&s.indexed===x?.version // only its place is another
  if(!still){s.count=o.count;s.from=d.start;s.range=d.count;s.placed=m?m.version:0;s.coloured=c?c.version:0;s.pointed=p?.version;s.indexed=x?.version}
  return same?still?STANDS:MOVED:OTHER
}
// The numbers of its own that a thing has on the card. Of a mover (a car's body, a wheel, a figure, the crowd) only its place
// changes, its bones and its instances: those are written straight, and three.js's round (fetch every number of the thing's
// nodes, compare them, look at its corners and its pictures) is left for each TURNSth time. What else it has (its material's
// colours) must have stood still for `need` such rounds, more each time it did not.
// place: the block with its place; slots: its matrices, where in it and which of the thing's own each may be (a figure also has the
// two it was bound by, one of which may go with its place; more than one while they hold the same numbers); bones: their buffer.
// turn: where the matrix of its normals lies in it (a plain surface's program has one), which follows from its place.
const world=o=>o.matrixWorld.elements,bound=[world,o=>o.bindMatrix.elements,o=>o.bindMatrixInverse.elements]
export function placeOf(o){
  const state=o.getNodeBuilderState();let place=null,slots=null,bones=null,store=false,turn=null;const others=[]
  if(state.updateBeforeNodes?.length||state.updateAfterNodes?.length)return null
  for(const g of o.getBindings()){
    if(g.name==='render')continue
    for(const b of g.bindings){
      if(b.isUniformsGroup){const m=b.uniforms.filter(u=>u.isMatrix4Uniform);if(m.length&&!place){const t=b.uniforms.filter(u=>u.isMatrix3Uniform);place=b;turn=t.length===1?{at:t[0].offset,follows:false}:null;slots=m.map(u=>({at:u.offset||0,of:o.object?.isSkinnedMesh?bound:[world]}))}else others.push(b)}
      else if(b.isUniformBuffer){if(bones||!o.object?.isSkinnedMesh)return null;bones=b}
      else if(b.isStorageBuffer)store=true
    }
  }
  return place&&{o,place,slots,turn,bones,store,others,seen:0,since:0,need:SETTLE,mark:NaN}
}
const same=(v,at,e)=>{for(let i=0;i<16;i++)if(v[at+i]!==e[i])return false;return true}
// The matrix of the normals as three.js makes it (ModelNode), a row of four for each three in the block.
const normal=new Matrix3(),upright=new Matrix4()
const normals=e=>{upright.elements=e;return normal.getNormalMatrix(upright).elements} // (quick-numbers.js: no fromArray)
// After three.js's round: whether the block holds the thing's place, and the rest is as it was the last time.
export function learn(q,e){
  const v=q.place.values,{object}=q.o;let mark=0,own=false,n=0
  const {slots}=q
  // B1982: looked at in place: what is known stays as it is in nearly every round, and each made a dozen lists.
  for(let i=0;i<slots.length&&!own;i++){const {at,of}=slots[i];own=of.includes(world)&&same(v,at,e)}
  if(own){
    for(let i=0;i<slots.length;i++){
      const s=slots[i],{at,of}=s;let all=true
      for(let k=0;k<of.length&&all;k++)all=same(v,at,of[k]===world?e:of[k](object))
      if(!all)s.of=of.filter(f=>same(v,at,f===world?e:f(object)))
      if(s.of.length)slots[n++]=s // (the others never change, or it is not ready)
    }
    slots.length=n
    const {turn}=q
    if(turn){const m=normals(e);turn.follows=true;for(let i=0;i<9;i++)if(v[turn.at+i+(i/3|0)]!==m[i])turn.follows=false}
    const from=turn?.follows?turn.at:-12
    for(let i=0;i<v.length;i++){
      if(i>=from&&i<from+12)continue
      let its=false;for(let k=0;k<n;k++){const {at}=slots[k];if(i>=at&&i<at+16)its=true}
      if(!its)mark+=(v[i]||0)*(i+1.37)
    }
  }
  for(const b of q.others){const w=b.values;for(let i=0;i<w.length;i++)mark+=(w[i]||0)*(i+1.37)}
  if(own&&mark===q.mark)q.seen++
  else{if(q.mark===q.mark)q.need=Math.min(q.need*4,MOST);q.seen=0}
  q.mark=mark;q.since=0
}
export const ready=q=>q.seen>=q.need&&++q.since<TURNS
// The thing's matrices into its block. -1: it is not known which of its own goes where; 0: they stood; 1: something is new.
export function put(q,e){
  const v=q.place.values,d=q.place.buffer,{object}=q.o;let fresh=0
  for(const {at,of} of q.slots)if(of.length>1){
    const a=of[0]===world?e:of[0](object)
    for(let k=1;k<of.length;k++){const b=of[k](object);if(b!==a)for(let i=0;i<16;i++)if(a[i]!==b[i])return -1}
  }
  for(const {at,of} of q.slots){
    const m=of[0]===world?e:of[0](object)
    if(!same(v,at,m)){fresh=1;for(let i=0;i<16;i++)d[at+i]=v[at+i]=m[i]}
  }
  if(fresh&&q.turn?.follows){const {at}=q.turn,m=normals(e);for(let i=0;i<9;i++){const k=at+i+(i/3|0);d[k]=v[k]=m[i]}}
  return fresh
}
// A thing's square, by the middle of what it draws.
export function squareOf(x,z,size=SQUARE){return Math.floor(x/size)*8192+Math.floor(z/size)}
// B1982: a square's things and its recording. Of a drive's pictures every other one had some square whose things were others than
// those recorded: one more had come into the picture at its edge, or one had left it. The recording was thrown away and all of the square
// drawn one by one until it had stood for some frames again. Now a recording is played on while those of its things that are not asked for
// are only outside the picture (gone), where the card draws nothing of them, and what has come is drawn beside it until it has been
// there for some frames.
export const cellOf=()=>({still:false,part:-1,bundle:null,depth:null,members:[],now:[],loose:[],listed:false,uses:0,seen:0,calls:0,triangles:0})
export const ALL=120 // pictures in which each square that holds anything is looked at once
export const IDLE=60 // pictures after which a square that is not drawn is looked at for things of a tile taken down
export const PATIENT=4,LEFT=60,KEPT=32 // how many times SAME the first comer waits for those after it; a thing not asked for so many times is not recorded again
// (KEPT: of a square of things that are chosen once in some pictures, keep-rules.js: what lies outside costs the card next to nothing)
export function arrange(cell,gone,same=SAME){
  const u=++cell.uses,{now,loose,members,bundle}=cell;loose.length=0
  for(const s of now){if(s.was!==u-1)s.came=u;s.was=u;if(!bundle||s.bundle!==bundle)loose.push(s)}
  if(bundle&&now.length-loose.length<members.length)for(const s of members)if(s.was!==u&&!(s.bundle===bundle&&gone(s))){
    cell.bundle=cell.depth=null;loose.length=0;for(const q of now)loose.push(q)
    break
  }
  if(!loose.length)return false
  let first=0,last=Infinity
  for(const s of loose){const n=u-s.came;if(n>first)first=n;if(n<last)last=n}
  return last>=same||first>=same*PATIENT
}
// What is recorded: what is there, and what the recording had that may come back.
export function union(cell,left=LEFT){
  const u=cell.uses,list=cell.now.slice()
  if(cell.bundle)for(const s of cell.members)if(s.was!==u&&u-s.was<left)list.push(s)
  return list
}

// commons: webgpu-commons.js. plain: what a thing's own hooks are when it has none.
// packed(geometry): whether its corners' packed copies (webgpu-patch.js) are as they were (0), were written anew (1), or must be
// made by three.js's way (-1).
// stats.sharing: share() below. stats.lasting: B1982's three savings (recordings that outlast what leaves the picture, those of the sun's maps, see-through things asked
// by turns), to be turned off for a comparison in one page.
// depth: webgpu-depth.js. lean: webgpu-lean.js: {places, groups}, where the numbers of what moves lie side by side. keep: keep-rules.js.
export function bundles(renderer,scene,{commons,plain,packed=()=>-1,depth=null,lean=null,keep=null,core=null}){
  const {backend}=renderer,nodes=renderer._nodes,states=new OnKey(),cells=new Map(),used=[],stats={on:true,lasting:true,sharing:true,shared:0,normal:0,straight:0,played:0,recorded:0,squares:0,changed:0,quickly:true,quick:0,slow:0,cast:0,castStraight:0,castPlayed:0,looked:0,kept:0}
  let frame=0,epoch=-1,context=null,key='',fog=null,slots=0,ours=false,all=0
  const needs=nodes.needsRefresh,draw=backend.draw,objects=renderer._renderObjects
  nodes.needsRefresh=function(o){
    if(casting){
      const first=o.getMonitor().renderId!==this.getNodeFrameForRender(o).renderId,changed=needs.call(this,o),s=casts.get(o)
      if(s&&!first){if(changed)s.age=0;else s.age++}
      return changed
    }
    const changed=needs.call(this,o)
    if(changed&&ours&&o.scene===scene){const s=states.get(o.object);if(s&&s.o===o){s.age=0;s.bundle=null;stats.changed++}}
    return changed
  }
  backend.draw=function(o,info){
    if(casting){
      const s=castOf(o.object,o.context)
      if(s.drawn===pass)s.odd=true // more than one draw for it: three.js's way
      s.drawn=pass
      if(s.o!==o&&this.get(o.pipeline).pipeline){s.o=o;s.age=0;casts.set(o,s)}
    }
    if(ours&&o.scene===scene){const s=states.get(o.object);if(s&&s.o!==o&&o.material===s.material&&this.get(o.pipeline).pipeline){s.o=o;s.age=0;s.bundle=null;s.calm=commons.calm(o)}}
    return draw.call(this,o,info)
  }
  const fresh=ctx=>{const u=backend.utils;return [u.getSampleCountRenderContext(ctx),u.getCurrentDepthStencilFormat(ctx),u.getCurrentColorFormats(ctx)].join()}
  const drop=c=>{c.bundle=c.depth=null;c.uses++}
  function forget(){for(const c of cells.values())drop(c)}
  // Whether a recorded thing that is not asked for is as it was, still in the city, and not asked for because it is outside this picture.
  const frustum=new Frustum(),view=new Matrix4(),ball=new Sphere();let seenBy=null,left=AT_ONCE
  function seeing(camera){
    if(seenBy===camera)return
    seenBy=camera;frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
  }
  function gone(s){
    const {object}=s;if(!stats.lasting||!object.frustumCulled)return false
    for(let o=object;o!==scene;o=o.parent)if(!o)return false
    const around=object.boundingSphere!==undefined?object.boundingSphere:object.geometry.boundingSphere
    if(!around||frustum.intersectsSphere(ball.copy(around).applyMatrix4(object.matrixWorld)))return false
    if(s.hook)object.onBeforeRender()
    if(s.lends)object.onBeforeShadow(renderer,object,s.by,s.by,object.geometry,s.o.material,null)
    const is=look(s,object,object.material,object.geometry);let stands=is===STANDS
    if(stands&&s.sent)told(s)
    if(s.lends)object.onAfterShadow(renderer,object,s.by,s.by,object.geometry,s.o.material,null)
    // (In a map, what a program shares must have been sent first.)
    if(stands&&(frame+s.slot)%TURNS===0&&(!s.ctx||s.o.getMonitor().renderId===nodes.getNodeFrameForRender(s.o).renderId)&&needs.call(nodes,s.o)){update(s.o);stands=false}
    if(!stands){s.age=s.still=0;s.bundle=null;if(is===OTHER)s.o=null}
    return stands
  }
  // A square's things in one of its orders, or of one of the sun's maps. Those of a square long left are let go.
  // (every: those that hold anything. It had each square the player had ever passed, looked at one a picture: after some minutes the
  // things of a tile taken down waited thousands of pictures for their turn, 0.4 GB of them.)
  const every=[];let round=0
  const within=o=>{for(;o;o=o.parent)if(o===scene)return true;return false}
  function cellAt(all,key){let c=all.get(key);if(!c)all.set(key,c=cellOf());return c}
  function clean(){
    for(let k=Math.ceil(every.length/ALL);k--;){
      if(round>=every.length)round=0
      const c=every[round],n=renderer.info.frame-c.seen
      if(c.kept){round++;continue} // played as it was chosen, and looked at there (same)
      // (Else they hold on to a tile taken down. One that is only out of the picture may come back.)
      if(n>900||n>IDLE&&(!c.bundle||c.members.some(s=>!within(s.object))||c.loose.some(s=>!within(s.object)))){
        drop(c);c.programs=null;c.members.length=c.loose.length=c.now.length=0;c.listed=false
        const last=every.pop();if(last!==c)every[round]=last
      }else round++
    }
  }
  // A hook that does no more than write into the thing's own place (car-shine.js lampRow) is run here, before the look at it.
  const hook=o=>o.onBeforeRender.place===true
  function stateOf(object,geometry,order){
    let s=states.get(object)
    if(s&&s.order===order)return s
    const ball=geometry.boundingSphere,e=object.matrixWorld.elements,c=ball?.center??{x:0,y:0,z:0}
    const at=squareOf(e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12],e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14])+order*1e9
    states.set(object,s={object,square:at,part:-1,restless:false,cell:cellAt(cells,at),order,core:null,was:-1,came:0,hook:hook(object),bones:!!object.isSkinnedMesh,slot:slots++%TURNS,o:null,age:0,is:OTHER,need:SETTLE,calm:false,bundle:null,material:null,geometry:null,odd:object.onBeforeRender!==plain.onBeforeRender&&!hook(object)||object.onAfterRender!==plain.onAfterRender||!!object.isBatchedMesh})
    return s
  }
  // B1982: what stands still and is chosen once in some pictures (keep-rules.js) is recorded apart from what moves, or has shown that it
  // changes (restless): each part's squares by themselves. part: -1 of what goes by the picture.
  function seat(s,part){
    s.part=part;s.bundle=null;s.was=-1;const c=s.cell=cellAt(cells,s.square+(part+1)/16);c.part=part;c.still=part>=0
  }
  // By part: the recordings of its last choice, by their order, to be played as they are, and all that has to be as it was for that:
  // held: of each thing in them (out: it lay outside the picture, and need only still be there), above: what they hang on.
  const kept=Array.from({length:keep?keep.ids.length:0},()=>({back:[],held:[],above:[],cells:[]}));let askPart=0,askAt=0
  const lists=[] // the parts' recordings together, by order
  function remember(s,out,held,above,known,groupOrder=0,renderOrder=0){
    const {object:o}=s,g=o.geometry,f=o.isInstancedMesh?g.attributes.standFade:undefined
    held.push({s,o,out,on:o.parent,material:o.material,geometry:g,count:o.count,m:o.instanceMatrix??null,placed:o.instanceMatrix?.version,f,faded:f?.version,groupOrder,renderOrder})
    for(let a=o.parent;a&&a!==scene;a=a.parent){const q=known.get(a);if(q){if(out||q.seen)break;q.seen=true}else{const q={a,on:a.parent,seen:!out};known.set(a,q);above.push(q)}}
  }
  // Whether all of them still stand, are shown and look the same: a few numbers of each. One that looks otherwise goes its own way from now
  // on. (One that is let move again is in the list as a mover from then on.)
  function same(held,above){
    let ok=true
    for(let i=0;i<above.length;i++){const {a,on,seen}=above[i];if(a.parent!==on||a.matrixAutoUpdate||seen&&!a.visible){ok=false;break}}
    for(let i=0;i<held.length;i++){
      const h=held[i],{o}=h
      if(o.parent!==h.on||o.matrixAutoUpdate||!h.out&&!o.visible)ok=false
      else if(o.material!==h.material||o.geometry!==h.geometry||o.count!==h.count||h.m&&(o.instanceMatrix!==h.m||h.m.version!==h.placed)||h.f&&h.f.version!==h.faded){h.s.restless=true;ok=false}
    }
    return ok
  }
  function hold(n){
    for(let p=0;p<kept.length;p++)if(keep.fresh[p]){const k=kept[p];for(const c of k.cells)c.kept=false;k.back.length=k.held.length=k.above.length=k.cells.length=0;k.known=new Map()}
    for(let i=0;i<n;i++){
      const {order,groupOrder,renderOrder,used}=rounds[i]
      for(const cell of used){
        if(!cell.still||!cell.bundle)continue
        const {back,held,above,known,cells}=kept[cell.part];cells.push(cell);cell.kept=true;let b=back.at(-1)
        if(b?.order!==order)back.push(b={order,groupOrder,renderOrder,part:cell.part,play:[],depth:[],calls:0,triangles:0})
        b.play.push(cell.bundle);if(cell.depth)b.depth.push(cell.depth);b.calls+=cell.calls;b.triangles+=cell.triangles
        for(const s of cell.members){const out=s.was!==cell.uses;remember(s,out,held,above,known,groupOrder,renderOrder);if(!out)keep.settle(s.object)}
      }
    }
    lists.length=0;stats.kept=0
    for(const k of kept){stats.kept+=k.held.length;for(const b of k.back)lists.push(b)}
    lists.sort((a,b)=>a.order-b.order)
  }
  // Which parts' things no longer stand as they did. False: none of them is of use.
  stats.steady=stale=>{
    if(!stats.on||!context||scene.fogNode!==fog||commons.epoch!==epoch)return false
    for(let p=0;p<kept.length;p++)if(!same(kept[p].held,kept[p].above))stale[p]=1
    return true
  }
  // The same for a map of the sun (csm.js). c: keep-rules.js castChoice().
  stats.castSteady=c=>c.ctx!==null&&stats.on&&stats.lasting&&same(c.held,c.above)&&c.held.every(({o})=>o.castShadow||o.userData.farShadow)
  function castHold(c,ctx){
    for(const q of c.cells??=[])q.kept=false
    c.cells.length=c.held.length=c.above.length=c.play.length=c.firsts.length=c.loose.length=c.calls=c.triangles=0;c.ctx=ctx
    const known=new Map(),there=new Set(),told=new Set()
    for(const cell of castUsed){
      if(!cell.still||!cell.bundle)continue
      c.cells.push(cell);cell.kept=true;c.play.push(cell.bundle);c.calls+=cell.calls;c.triangles+=cell.triangles
      for(const s of cell.members){const out=s.was!==cell.uses;remember(s,out,c.held,c.above,known);if(!out)there.add(s.object)}
      for(const {o} of cell.programs??=programs(cell)){const m=o?.getMonitor();if(m&&!told.has(m)){told.add(m);c.firsts.push(o)}}
    }
    for(const o of c.set)if(!there.has(o))c.loose.push(o)
  }
  stats.one=(to,c)=>{for(const {held} of c?[c]:kept)for(const h of held)if(!h.out){to.push(h.o,h.geometry,h.material,h.groupOrder,0,null,null);return}}
  // All of them as a list after all: the picture goes elsewhere than the last one.
  function listed(list){
    const all=list.slice(),there=new Set(list.map(i=>i.object))
    for(let p=0;p<kept.length;p++){
      if(!keep.fresh[p])for(const {o,out,geometry,material,groupOrder,renderOrder} of kept[p].held)if(!out&&!there.has(o))all.push({id:o.id,object:o,geometry,material,groupOrder,renderOrder,z:0,group:null,clippingContext:null})
      keep.fresh[p]=keep.stale[p]=1
    }
    return all.sort((a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder)
  }
  function update(o){nodes.updateBefore(o);renderer._geometries.updateForRender(o);nodes.updateForRender(o);renderer._bindings.updateForRender(o);nodes.updateAfter(o)}
  // B1982: what all things of a program read in a map (its camera, the wind), without the thing's own: the first of each program had all of
  // its own searched and sent along with it, 13 things in every picture.
  // What they read lies with the movers' places (webgpu-lean.js): the map moves along in a drive, and some 25 blocks a picture were each
  // sent by themselves.
  const common=new WeakMap(),beside=new WeakSet()
  function share(o){
    const {updateNodes:all}=o.getNodeBuilderState(),at=nodes.getNodeFrameForRender(o),of=o.getBindings()
    let list=common.get(all);if(!list||list.of!==all.length){common.set(all,list=all.filter(n=>n.getUpdateType()!=='object'));list.of=all.length}
    for(const n of list)at.updateNode(n)
    for(const g of of)if(g.name==='render'){
      if(lean&&!beside.has(g)){beside.add(g);const own=g.bindings.filter(b=>b.isUniformsGroup&&backend.get(b).buffer);if(own.length)lean.groups.adopt(o,own.map(b=>[b,b]))}
      renderer._bindings._update(g,of)
    }
    stats.shared++
  }
  // stamp(), and what it cannot see: bones, and corners packed together.
  function look(s,object,material,geometry){
    const is=stamp(s,object,material,geometry),p=geometry.packed?packed(geometry):0
    // B1982: the share of its pixels each instance draws while it fades (fade-art.js): the drawing is the same, the recorded one too, so
    // the numbers are sent and it stands. Only asking by turns saw them: a recorded car's fade began up to TURNS pictures late.
    const f=object.isInstancedMesh?geometry.attributes.standFade:undefined
    if(f&&s.faded!==f.version){s.faded=f.version;if(is===STANDS&&s.o){renderer._geometries.updateForRender(s.o);s.sent=true}}
    if(p<0)return OTHER
    // Its share of the pixels in a fade (fade-art.js EACH): sent the whole way, as the short one knows only its place.
    if(object.standShare!==s.share){s.share=object.standShare;if(is!==OTHER&&!s.ctx){s.q=null;return MOVED}}
    if(!p&&!s.bones||is===OTHER)return is
    if(p)s.only=false;else if(is===STANDS)s.only=true // its bones alone
    return MOVED
  }
  // B1982: what has been sent whole without asking three.js is written into its notes on the thing: it took that for a change when it
  // was asked next, and sent all of it once more. (Not after the short way: that may have passed over a number of the thing's own.)
  function told(s){
    s.sent=false
    const {o}=s,m=o.getMonitor(),d=m.renderObjects?.get(o);if(!d)return
    const {attributes:now,index,drawRange:r}=o.geometry,g=d.geometry
    d.worldMatrix.copy(o.object.matrixWorld)
    for(const k in g.attributes)if(now[k])g.attributes[k].version=now[k].version
    g.indexVersion=index?index.version:null;g.drawRange.start=r.start;g.drawRange.count=r.count
    m.counted?.(o)
  }
  // A figure's joints, asked once a frame for all that is drawn with them (its skin, its outline, its shadows).
  const jointed=new WeakMap()
  function jointsOf(skeleton){
    const now=renderer.info.frame
    if(jointed.get(skeleton)!==now){jointed.set(skeleton,now);skeleton.update()}
    return skeleton.boneMatrices
  }
  // Sends a mover. sent: what all things of its program read (the camera) is on the card for this picture.
  function send(s,sent){
    const {o}=s,e=o.object.matrixWorld.elements;s.sent=false
    if(s.q?.o!==o)s.q=stats.quickly?placeOf(o)??{o,place:null}:null
    const q=s.q,b=q?.place
    if(b&&sent&&stats.quickly&&(s.only||!q.store)&&ready(q)){
      if(lean&&!q.moved&&backend.get(b).buffer){q.moved=true;lean.groups.adopt(o,q.bones?[[b,b],[q.bones,o.object.skeleton]]:[[b,b]])}
      const at=backend.get(b),bones=q.bones&&backend.get(q.bones),gpu=at.buffer,limbs=bones?.buffer,fresh=gpu&&(limbs||!q.bones)?put(q,e):-1
      if(fresh>=0){
        const {queue}=backend.device
        if(fresh){if(at.slot)lean.places.put(at.slot,b.buffer);else queue.writeBuffer(gpu,0,b.buffer)}
        if(bones?.slot){
          const now=renderer.info.frame // once a frame for all that share them
          if(bones.slot.frame!==now){lean.places.put(bones.slot,jointsOf(o.object.skeleton));bones.slot.frame=now}
        }else if(limbs)queue.writeBuffer(limbs,0,jointsOf(o.object.skeleton))
        if(!s.only)renderer._geometries.updateForRender(o) // its instances, its corners
        stats.quick++;return
      }
    }
    update(o);s.sent=true;stats.slow++;if(stats.why){const t='sent whole: '+(!b?'no place':!sent?'first of its program':q.seen<q.need?'numbers change, '+q.need:q.since>=TURNS?'its turn':'not on the card');(stats.why[t]??=[]).push((o.object.name||o.object.parent?.name||o.object.type)+'/'+(o.material.name||o.material.type))}
    if(b)learn(q,e)
  }
  // Asks three.js about one thing; what has changed is sent, and it is drawn the usual way for a while, longer each time.
  function ask(s){
    const {o}=s
    if(s.sent)told(s)
    // (What stands after all is trusted sooner the next time.)
    if(!needs.call(nodes,o)){s.need=Math.max(SETTLE,s.need>>2);return}
    update(o)
    s.age=0;s.bundle=null;s.need=Math.min(s.need*4,MOST);stats.changed++
  }
  function record(cell,ctx){
    const {info}=renderer,r=info.render,a=r.drawCalls,t=r.triangles,list=union(cell,cell.still?KEPT:LEFT)
    cell.programs=null;backend.beginBundle(ctx)
    try{
      for(const s of list){
        const {object}=s
        if(s.lends)object.onBeforeShadow(renderer,object,s.by,s.by,object.geometry,s.o.material,null)
        draw.call(backend,s.o,info)
        if(s.lends)object.onAfterShadow(renderer,object,s.by,s.by,object.geometry,s.o.material,null)
      }
    }finally{backend.finishBundle(ctx,cell)}
    cell.depth=null;cell.bundle=backend.get(cell).bundleGPU;cell.members=list;cell.loose.length=0
    cell.calls=r.drawCalls-a;cell.triangles=r.triangles-t;r.drawCalls=a;r.triangles=t
    for(const s of list)s.bundle=cell.bundle
    stats.recorded++
  }
  // Settles what of a square is played and what is drawn by itself.
  function settle(cell,ctx,play){
    cell.seen=renderer.info.frame;if(!cell.listed){cell.listed=true;every.push(cell)}
    if(arrange(cell,gone,cell.still?0:SAME)&&left>0){left--;record(cell,ctx)}
    if(cell.bundle)play.push(cell.bundle)
  }
  // For a look from outside: what each thing drawn the usual way lacks.
  function why({object:o,geometry:g,material:m,renderOrder,groupOrder,group},ctx){
    const s=states.get(o),t=group?'group':m.stencilWrite?'stencil':!s?'new':s.odd?'odd':!s.o?'not drawn yet':!s.calm?'not calm':s.o.context!==ctx?'context':s.age<s.need?s.age<2?'moves':'young':''
    if(t)(stats.why[t]??=[]).push((o.name||o.parent?.name||o.type)+'/'+(m.name||m.type)+(t==='young'?' '+s.need:''))
  }
  // The sun's maps (webgpu-shadows.js). Each has its own camera, which the programs of the shadows read from a buffer of their
  // own: the first thing of each program is asked in each map, which sends it. The others that stand are drawn straight once
  // three.js has answered SETTLE times that nothing about them has changed, and those that move are followed.
  // B1982: that goes for what lies in a recording and outside the map too: where a program had no other things, its camera stayed as it
  // was some metres back, and those houses, no longer outside by it, stood in the map as ghosts and threw a shadow on the street.
  const programs=c=>{const seen=new Set();return c.members.filter(({o})=>{const m=o?.getMonitor();return m&&!seen.has(m)&&seen.add(m)})}
  function tellAll(cells,ctx,id){
    for(const c of cells)if(c.bundle)for(const {o} of c.programs??=programs(c)){
      const m=o?.getMonitor();if(!m||m.renderId===id)continue
      m.renderId=id;m.sent=pass;share(o)
      if(other(o)){for(const q of castCells.get(ctx).values())drop(q);return}
    }
  }
  const casts=drawnTable(),castsOf=new OnKey(),asks=[]
  const castCells=new Map(),middle={x:0,y:0,z:0},castUsed=[],castPlay=[]
  let casting=false,pass=0
  function castOf(object,ctx){
    let all=castsOf.get(object);if(!all)castsOf.set(object,all=[])
    for(let i=0;i<all.length;i++)if(all[i].ctx===ctx)return all[i]
    const {boundingSphere:q}=object.geometry,c=q?.center??middle,e=object.matrixWorld.elements
    let maps=castCells.get(ctx);if(!maps)castCells.set(ctx,maps=new Map())
    // (What is drawn over the kept part of a map is a picture of its own.)
    const at=squareOf(e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12],e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14])+(renderer.autoClear===false?1e9:0),cell=cellAt(maps,at)
    const s={ctx,object,cell,maps,square:at,part:-1,restless:false,was:-1,came:0,bundle:null,lends:false,by:null,need:SETTLE,still:0,bones:!!object.isSkinnedMesh,slot:slots++%TURNS,o:null,age:0,drawn:-1,material:null,geometry:null,odd:!!object.isBatchedMesh}
    all.push(s);return s
  }
  // Whether what the things of a program share (the map's camera) is bound as another set than the last time.
  const sets=new WeakMap()
  function other(o){
    const m=o.getMonitor();let was=sets.get(m),is=false;if(!was)sets.set(m,was=[])
    for(const g of o.getBindings())if(g.name==='render'){const now=backend.get(g).group;if(was[g.index]!==now){is=was[g.index]!==undefined;was[g.index]=now}}
    return is
  }
  function shadows(list,camera,from,lights){
    const ctx=renderer._currentRenderContext,over=from.overrideMaterial;let id=-1;pass++;asks.length=castUsed.length=castPlay.length=0;let still=0,c=keep?.cast??null;seenBy=null;seeing(camera)
    // B1982: what stands in this map is played as it was last chosen: only what its programs read of the map is sent, once for each.
    if(c&&!c.anew){
      let lost=c.ctx!==ctx
      if(!lost)for(const o of c.firsts){
        if(id<0)id=nodes.getNodeFrameForRender(o).renderId
        const m=o.getMonitor();if(m.renderId===id)continue
        m.renderId=id;m.sent=pass;share(o);if(other(o))lost=true
      }
      if(lost){
        // Another shared texture: all of it is drawn from the list after all, and chosen anew the next time.
        const there=new Set(list.map(i=>i.object));list=list.slice()
        for(const {o,out,geometry,material} of c.held)if(!out&&!there.has(o))list.push({id:o.id,object:o,geometry,material,groupOrder:0,renderOrder:0,z:0,group:null,clippingContext:null})
        for(const q of castCells.get(ctx)?.values()??[])drop(q)
        c.at=null;c=null
      }else{castPlay.push(...c.play);renderer.info.render.drawCalls+=c.calls;renderer.info.render.triangles+=c.triangles;stats.castPlayed+=c.held.length}
    }
    for(const item of list){
      const {object,geometry,material}=item
      if(!object.castShadow)continue // three.js looks at it only when it is about to draw it
      // Some draw less of themselves into a map (a tree far off, a roof): a hook sets that and another puts it back.
      const hooks=object.onBeforeShadow!==plain.onBeforeShadow||object.onAfterShadow!==plain.onAfterShadow
      const s=castOf(object,ctx),part=c&&!s.restless&&!s.bones&&c.set.has(object)?0:-1
      if(s.part!==part){s.part=part;s.bundle=null;s.was=-1;s.cell=cellAt(s.maps,s.square+(part+1)/2);s.cell.still=part===0}
      const own=hooks&&!s.odd&&!item.group
      if(own)object.onBeforeShadow(renderer,object,camera,camera,geometry,over,null)
      const is=look(s,object,material,geometry)
      if(is!==STANDS){s.age=s.still=0;if(s.bundle){if(part===0)s.restless=true;s.bundle=null;s.need=Math.min(s.need*4,MOST)}if(is===OTHER)s.o=null}
      if(s.odd||!s.o||item.group){s.bundle=null;if(own)object.onAfterShadow(renderer,object,camera,camera,geometry,over,null);asks.push(item);continue}
      const {o}=s;still++
      // three.js has one material for all shadows and hands it these of each thing's own before it draws it.
      if(o.material===over){over.alphaTest=material.alphaTest;over.alphaMap=material.alphaMap}
      if(id<0)id=nodes.getNodeFrameForRender(o).renderId
      const m=o.getMonitor();let first=m.renderId!==id
      if(first&&stats.sharing){m.renderId=id;m.sent=pass;first=false;share(o);if(other(o))for(const c of castCells.get(ctx).values())drop(c)}
      if(is===MOVED){send(s,m.sent===pass||stats.sharing);m.sent=pass}
      else{
        if(first||s.age<SETTLE||(pass+s.slot)%TURNS===0){
          if(s.sent)told(s)
          if(!needs.call(nodes,o))s.age++
          else{update(o);if(!first){s.age=s.still=0;s.bundle=null}else if(other(o))for(const c of castCells.get(ctx).values())drop(c)}
        }
        // (Of what is kept, the others of its square are not here.)
        if(++s.still>=s.need&&stats.lasting&&(part<0||c.anew)){
          s.lends=own;s.by=camera
          if(!s.cell.now.length)castUsed.push(s.cell)
          s.cell.now.push(s)
          if(own)object.onAfterShadow(renderer,object,camera,camera,geometry,over,null)
          continue
        }
      }
      draw.call(backend,o,renderer.info)
      if(own)object.onAfterShadow(renderer,object,camera,camera,geometry,over,null)
    }
    if(castUsed.length||castPlay.length){
      const at=backend.get(ctx),r=renderer.info.render
      if(stats.sharing)tellAll(castUsed,ctx,id)
      for(const cell of castUsed)settle(cell,ctx,castPlay)
      if(castPlay.length){
        backend.playOnes?.(at);at.currentPass.executeBundles(castPlay)
        at.currentSets={attributes:{},bindingGroups:[],pipeline:null,index:null}
      }
      if(c?.anew)castHold(c,ctx)
      for(const cell of castUsed){
        if(cell.bundle){r.drawCalls+=cell.calls;r.triangles+=cell.triangles}
        for(const {o,object,lends} of cell.loose){
          if(lends)object.onBeforeShadow(renderer,object,camera,camera,object.geometry,over,null)
          draw.call(backend,o,renderer.info)
          if(lends)object.onAfterShadow(renderer,object,camera,camera,object.geometry,over,null)
        }
        stats.castPlayed+=cell.now.length-cell.loose.length;cell.now.length=0
      }
    }
    if(c?.anew&&!castUsed.length)castHold(c,ctx)
    casting=true
    try{if(asks.length)objects.call(renderer,asks,camera,from,lights,null)}finally{casting=false}
    stats.cast+=asks.length;stats.castStraight+=still
    readyMap(ctx,camera,from,lights)
  }
  // B1982: a new tile's things go through their first drawing before the tile is shown (webgpu-ahead.js), at the end of the city's picture
  // and of each map of the sun, where three.js has all it asks for: the target, the camera, the lights. After that they are known here
  // as well, and go the short way from their first picture on.
  const early=renderer.firsts?ahead(renderer.firsts):null,item={object:null,geometry:null,material:null,group:null,clippingContext:null},one=[item]
  stats.ahead=early
  function readied(o,camera,from,lights){
    if(!within(o))return false // its tile is taken down
    item.object=o;item.geometry=o.geometry;item.material=o.material
    try{objects.call(renderer,one,camera,from,lights,null)}finally{item.object=item.geometry=item.material=null}
  }
  function readyPicture(camera,from,lights){
    if(!early?.busy&&!early?.comers.length)return
    ours=true
    try{
      early.picture(c=>{
        const o=c.into===1?c.o:c.into?{object:c.o,material:c.material,geometry:c.o.geometry}:c
        if(o.object){ // what it will look like in a moment: it is not known here so before that
          const {object:q,material,geometry}=o,was=q.material,had=q.geometry
          q.material=material;q.geometry=geometry
          try{return readied(q,camera,from,lights)}finally{q.material=was;q.geometry=had}
        }
        const m=o.material
        if(!(m.transparent&&m.side===2&&!m.forceSinglePass))look(stateOf(o,o.geometry,orderOf(o)),o,m,o.geometry)
        return readied(o,camera,from,lights)
      })
    }finally{ours=false}
  }
  // (What stands goes into the kept part of the near map, which is drawn with autoClear on: castOf.)
  // B1982: and what stands just outside a kept map and has not been in it: the maps go ahead by steps, and each step had a row of houses at
  // once. NEXT m round the map, SOME of its things looked at in each drawing and MORE made ready, if the picture has hardly any new thing.
  const NEXT=60,SOME=200,MORE=2,turns=new WeakMap()
  const near=o=>{
    for(let a=o;a!==scene;a=a.parent)if(!a?.visible)return false
    const around=o.boundingSphere??o.geometry.boundingSphere;if(!around)return false
    ball.copy(around).applyMatrix4(o.matrixWorld)
    for(const p of frustum.planes)if(p.distanceToPoint(ball.center)<-ball.radius-NEXT)return false
    return true
  }
  function nextOnes(ctx,camera,from,cast){
    const {firsts}=renderer,c=keep?.cast,all=c?.from??from.children;let left=MORE,at=turns.get(ctx)??0
    if(firsts.news>1||firsts.made||!all.length)return
    for(let i=Math.min(SOME,all.length);i--&&left&&firsts.left(.5)>0;){
      const f=all[at=(at+1)%all.length],o=f.o??f
      if(!o.isMesh||o.isBatchedMesh||o.isInstancedMesh&&!o.count||f.radius<c?.least||!c&&!o.castShadow||Array.isArray(o.material))continue
      const known=castsOf.get(o);let there=false
      if(known)for(let k=0;k<known.length;k++)if(known[k].ctx===ctx&&(known[k].o||known[k].tried))there=true
      if(there)continue
      seeing(camera);if(!near(o))continue
      left--;castOf(o,ctx).tried=true;stats.next=(stats.next||0)+1;firsts.quietly(()=>cast(o))
    }
    turns.set(ctx,at)
  }
  function readyMap(ctx,camera,from,lights){
    const {autoClear}=renderer,far=camera.userData.cascade>0
    const cast=o=>{
      const s=castOf(o,ctx),{castShadow}=o,over=from.overrideMaterial;o.castShadow=true
      try{
        if(o.onBeforeShadow!==plain.onBeforeShadow)o.onBeforeShadow(renderer,o,camera,camera,o.geometry,over,null)
        look(s,o,o.material,o.geometry);s.drawn=-1
        readied(o,camera,from,lights)
        if(o.onAfterShadow!==plain.onAfterShadow)o.onAfterShadow(renderer,o,camera,camera,o.geometry,over,null)
      }finally{o.castShadow=castShadow}
    }
    // (What moves is drawn over the kept part of the near map.)
    if(early?.shades.length&&!far&&!autoClear){casting=true;try{early.shade(c=>cast(c.o))}finally{casting=false}}
    if(early&&!early.busy&&autoClear){casting=true;try{nextOnes(ctx,camera,from,cast)}finally{casting=false}}
    if(!early?.busy)return
    seeing(camera);renderer.autoClear=casting=true
    try{
      early.map(camera,o=>{
        const flag=o.userData.farShadow,{boundingSphere:q}=o.geometry
        if(o.matrixAutoUpdate||o.material.transparent&&!o.castShadow)return false
        if(far?!caster({flag:flag??(o.castShadow?undefined:false),instanced:!!o.isInstancedMesh,radius:q?.radius??0},2):!o.castShadow)return false
        const around=o.boundingSphere??q
        return !around||frustum.intersectsSphere(ball.copy(around).applyMatrix4(o.matrixWorld))
      },cast)
    }finally{casting=false;renderer.autoClear=autoClear;seenBy=null}
  }
  const rest=[]
  renderer._renderObjects=function(list,camera,from,lights,pass=null){
    if(from.isShadowStage&&pass===null&&stats.on)return shadows(list,camera,from,lights)
    if(from!==scene||pass!==null||!stats.on||!list.length||scene.overrideMaterial||camera.isArrayCamera)return objects.call(this,list,camera,from,lights,pass)
    if(list[0].material.transparent)return clear(list,camera,from,lights)
    const ctx=this._currentRenderContext,k=fresh(ctx),told=commons.epoch
    // Another target, another shared texture, another fog: everything asked and recorded anew.
    const keeps=keep!==null&&keep.now===1
    if(ctx!==context||k!==key||told!==epoch||scene.fogNode!==fog){if(cores&&keep.core){list=cores.back(list);keep.core=false}else cores?.forget();if(keeps)list=listed(list);context=ctx;key=k;epoch=told;fog=scene.fogNode;forget();all=frame+1}
    frame++;seenBy=null;seeing(camera);left=AT_ONCE;clean();if(this.firsts)this.firsts.eye=camera
    asked=false;straight=normal=followed=squares=0
    ours=true;let n=0;stats.looked=list.length
    // What is played as it was is asked by turns as well, some in each picture; the first also has the shared block sent.
    if(keeps)for(let q=Math.ceil(stats.kept/ROUND);q--;){
      for(let k=0;k<kept.length&&(askAt>=kept[askPart].held.length||keep.fresh[askPart]);k++){askPart=(askPart+1)%kept.length;askAt=0}
      const h=kept[askPart].held[askAt++]
      if(!h||keep.fresh[askPart])break
      if(h.out||h.s.bundle===null)continue
      asked=true;ask(h.s);if(!h.s.age){h.s.restless=true;keep.stale[askPart]=1}
    }
    // three.js has sorted them by their order: those of one order after the other, each in its own recordings. All are looked at
    // before the first is drawn, so that the depth of the whole city can come first.
    const own=!!cores&&keeps&&keep.core;let played=!own
    try{
      const behind=keeps?lists:none;let b=0
      for(let i=0,j;i<list.length||b<behind.length;i=j){
        const here=i<list.length?list[i].groupOrder*1e3+list[i].renderOrder:Infinity,there=b<behind.length?behind[b].order:Infinity
        const {groupOrder,renderOrder}=here<=there?list[i]:behind[b],r=rounds[n++]??={rest:[],follow:[],used:[],play:[],alone:[],back:[]}
        r.order=Math.min(here,there);r.groupOrder=groupOrder;r.renderOrder=renderOrder
        for(;b<behind.length&&behind[b].order===r.order;b++)if(!keep.fresh[behind[b].part])r.back.push(behind[b])
        for(j=i;j<list.length&&list[j].groupOrder===groupOrder&&list[j].renderOrder===renderOrder;)j++
        gather(r,list,i,j,r.order,ctx,keeps)
      }
      if(depth?.able(ctx)){
        first.length=alone.length=0
        for(let i=0;i<n;i++){
          const r=rounds[i]
          for(const b of r.back)for(const d of b.depth)first.push(d)
          for(const cell of r.used){
            if(cell.bundle&&(cell.depth??=depth.record(cell.members,ctx)))first.push(cell.depth)
            for(const s of cell.loose)if(hides(s))alone.push(s)
          }
          for(const s of r.alone)if(hides(s))alone.push(s)
        }
        if(first.length||alone.length)depth.play(first,ctx,alone)
      }
      for(let i=0;i<n;i++){
        if(!played&&rounds[i].order>=0){played=true;asked=cores.draw(ctx,frame,TURNS,asked)}
        show(rounds[i],camera,from,lights,ctx)
      }
      if(!played){played=true;asked=cores.draw(ctx,frame,TURNS,asked)}
      if(keeps)hold(n)
    }finally{
      ours=false;if(keep)keep.core=false
      for(let i=0;i<n;i++){const r=rounds[i];for(const cell of r.used)cell.now.length=0;r.rest.length=r.follow.length=r.used.length=r.play.length=r.alone.length=r.back.length=0}
    }
    readyPicture(camera,from,lights)
    stats.normal=normal;stats.followed=followed;stats.straight=straight;stats.squares=squares
  }
  // Whether what a material fades and glows by is other than the last time this thing was drawn.
  const tints=m=>[m.opacity,m.alphaTest,m.emissiveIntensity??0,m.color?.r??0,m.color?.g??0,m.color?.b??0,m.emissive?.r??0,m.emissive?.g??0,m.emissive?.b??0,m.roughness??0,m.metalness??0]
  function tinted(s,m){
    const t=s.tint
    if(!t){s.tint=Float64Array.from(tints(m));return true}
    const c=m.color,e=m.emissive
    if(t[0]===m.opacity&&t[1]===m.alphaTest&&t[2]===(m.emissiveIntensity??0)&&(!c||t[3]===c.r&&t[4]===c.g&&t[5]===c.b)&&(!e||t[6]===e.r&&t[7]===e.g&&t[8]===e.b)&&t[9]===(m.roughness??0)&&t[10]===(m.metalness??0))return false
    t.set(tints(m));return true
  }
  // What is seen through is drawn from the far to the near, one after the other, so nothing of it is recorded. It often fades:
  // each is asked in every picture whether it has changed, but three.js need not search for what belongs to it.
  function clear(list,camera,from,lights){
    const ctx=renderer._currentRenderContext,flush=()=>{if(rest.length){objects.call(renderer,rest,camera,from,lights,null);rest.length=0}}
    rest.length=0;ours=true;stats.clear=list.length;stats.clearNormal=0
    try{
      for(const item of list){
        // B1982: a cloud of points (the drops of the rain) as the squares that are drawn for it, and sprites too: in the rain those two went
        // through all of three.js's search in every picture. (A sprite has a turn and a middle of its own, so it is always asked.)
        const from=item.object,squares=from.isPoints&&!!renderer.square,object=squares?renderer.square(from):from,geometry=squares?object.geometry:item.geometry,material=squares?object.material:item.material
        // (Its far side first, then the near one: two draws.)
        const s=item.group||object.isPoints||material.side===2&&!material.forceSinglePass?null:stateOf(object,geometry,item.groupOrder*1e3+item.renderOrder)
        if(s?.hook)object.onBeforeRender()
        const is=s?look(s,object,material,geometry):OTHER
        if(s&&is===OTHER)s.o=null
        if(!s||s.odd||!s.o||s.o.context!==ctx||frame===all){rest.push(item);stats.clearNormal++;continue}
        flush()
        if(s.sent&&is!==MOVED)told(s)
        const {o}=s,tint=tinted(s,material)
        // B1982: that it fades is seen by its material's own numbers; the rest is asked by turns, as of what is not seen through.
        if(stats.lasting&&asked&&s.calm&&!tint&&s.age>=SETTLE&&!material.isShaderMaterial&&!object.isSprite){
          if(is===MOVED)send(s,true)
          else if((frame+s.slot)%TURNS===0&&needs.call(nodes,o)){update(o);s.age=0}
        }else if(is===MOVED||needs.call(nodes,o)){update(o);s.age=is===MOVED&&!tint?s.age+1:0}
        else s.age++
        draw.call(backend,o,renderer.info)
      }
      flush()
    }finally{ours=false;rest.length=0}
  }
  // B2297: the core draws what it knows (tuum-draws.js).
  const kill=backend.destroyAttribute;let killed=0
  if(core)backend.destroyAttribute=function(a){killed++;return kill.call(this,a)}
  const cores=renderer.cores=core?.({killed:()=>killed,states,ask,send,look,draw:s=>draw.call(backend,s.o,renderer.info),same:o=>renderer.ones.same(o),noted:o=>renderer.ones.noted(o),STANDS,OTHER,
    renew(s){const {o}=s;if(s.sent)told(s);if(needs.call(nodes,o))update(o);if(s.q?.place)learn(s.q,o.object.matrixWorld.elements)},
    })??null
  let asked=false,straight=0,normal=0,followed=0,squares=0
  const rounds=[],first=[],alone=[],none=[]
  // Whether a thing outside the recordings is large enough to hide others behind it.
  const hides=s=>{const b=s.geometry?.boundingSphere;return !!b&&b.radius>=HIDES}
  // B1982: from the second picture on a thing goes the short way, not from the fifth: it is asked there in every picture too until it has
  // stood for some, and in a drive a dozen new ones a picture went through all of three.js's search.
  // Which way each thing of one order goes. What has changed is sent here, before anything is drawn.
  function gather({rest,follow,used,play,alone},list,i,j,order,ctx,keeps){
    for(;i<j;i++){
      const item=list[i],{object,geometry,material}=item
      if(stats.why)why(item,ctx)
      if(item.group||material.stencilWrite){rest.push(item);continue}
      const s=stateOf(object,geometry,order);if(s.core!==null&&keeps&&keep.core)continue
      const part=keeps&&!s.restless&&!s.hook&&!s.bones&&!s.odd&&keep.stands(object)?keep.part(object):-1
      if(s.part!==part&&(keeps||part>=0))seat(s,part)
      if(s.hook)object.onBeforeRender()
      const is=look(s,object,material,geometry)
      if(is!==STANDS){if(s.bundle&&part>=0)s.restless=true;s.age=0;s.bundle=null;if(is===OTHER)s.o=null}
      if(s.odd||!s.o||s.o.context!==ctx||frame===all){rest.push(item);continue}
      if(is===MOVED||!s.calm||++s.age<s.need){if(is===MOVED&&cores&&keeps&&keep.core)cores.take(s,item,ctx);follow.push(s);s.is=is;continue}
      if(cores&&keeps&&keep.core&&cores.take(s,item,ctx)){alone.push(s);continue}
      // The first of a picture also has the shared block sent (webgpu-commons.js).
      if(!asked||(frame+s.slot)%TURNS===0){asked=true;ask(s);if(!s.age){follow.push(s);s.is=MOVED;continue}}
      // (Of a part that is kept, the others of its square are not here.)
      if(part>=0&&!keep.fresh[part]){alone.push(s);continue}
      if(!s.cell.now.length)used.push(s.cell)
      s.cell.now.push(s)
    }
    for(const cell of used)settle(cell,ctx,play)
  }
  function show({rest,follow,used,play,alone,back},camera,from,lights,ctx){
    const at=backend.get(ctx),r=renderer.info.render
    for(const b of back){for(let i=0;i<b.play.length;i++)play.push(b.play[i]);r.drawCalls+=b.calls;r.triangles+=b.triangles}
    if(play.length){
      backend.playOnes?.(at);at.currentPass.executeBundles(play)
      // The pass knows nothing of what a bundle has set.
      at.currentSets={attributes:{},bindingGroups:[],pipeline:null,index:null}
    }
    for(const cell of used){
      if(cell.bundle){r.drawCalls+=cell.calls;r.triangles+=cell.triangles;stats.played+=cell.now.length-cell.loose.length}
      for(const s of cell.loose){draw.call(backend,s.o,renderer.info);straight++}
    }
    for(const s of alone){draw.call(backend,s.o,renderer.info);straight++}
    // (A mover is sent as it is; one that stood is asked, as three.js would.)
    for(const s of follow){
      const {o}=s
      if(s.is===MOVED)send(s,asked&&s.calm)
      else{if(s.sent)told(s);if(needs.call(nodes,o)){update(o);s.age=0}}
      draw.call(backend,o,renderer.info)
    }
    if(rest.length)objects.call(renderer,rest,camera,from,lights,null)
    normal+=rest.length;followed+=follow.length;squares+=play.length
  }
  return stats
}
