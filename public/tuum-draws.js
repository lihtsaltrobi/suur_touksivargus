// tuum-draws.js (B2296, B2297, docs/tuum.md): the solid things of the picture drawn by the core. three.js draws a thing as ever until it is known what it takes
// (webgpu-bundles.js, webgpu-lean.js); then its record goes to the core (tuum-orders.js), and nobody looks for it, sorts it or sends its place any more. For a picture
// the core says which of its records are in it; each of those, some 120, is looked at here: whether it is shown and still the same thing. Then the core writes
// the orders. What has changed goes back to the old way in the same picture and comes again when it has settled.
// Not here, the old way: what is seen through, what draws over things or in an order of its own, crowds that change, and whatever nobody understands.
import {T} from './art.js'
import {none} from './put-away.js'
import {walks,spots,spotOf} from './freeze.js'
import * as rows from './tuum-scene.js'
import {boxOutside} from './boxes.js'
import {hooks} from './tuum-places.js'
import {orders,pages,play,names,given,drawn,matrixOf,suits,PICTURE} from './tuum-orders.js'

const NEW=40,ROUND=16 // taken over in one picture at the most; of what stands a part so small is looked at in each picture
export const placesOf=pages
// inside: webgpu-bundles.js's own: look, ask, send, renew(s): all of a thing's numbers sent three.js's way; same(o): whether webgpu-lean.js's note of it still holds.
export function coreDraws({renderer,scene,core,places,keep,inside}){
  const store=orders(core,globalThis.__device?given:names()),all=[],plain=T.Object3D.prototype,{backend}=renderer
  const planes=new Float64Array(24),view=new T.Matrix4(),frustum=new T.Frustum(),ball=new T.Sphere(),of=[] // of: the thing of each record
  const stats={on:true,records:0,chosen:0,drawn:0,taken:0,dropped:0,hidden:0,words:0,why:{},refused:{}}
  // What stands is asked about by its material: one thing of each in TURNS pictures, each by itself in eight times as many; when one has changed, all that wear it.
  const worn=new WeakMap(),wear=m=>{let q=worn.get(m);if(!q)worn.set(m,q={at:-1e9,news:0});return q}
  function asks(s,frame,turns){
    const q=wear(s.material),news=q.news>s.core.told
    if(!news&&((frame+s.slot)%turns||frame-q.at<turns&&(frame+s.slot)%(turns*8)))return false
    s.age=1;inside.ask(s);s.core.told=q.news;if(!news)q.at=frame
    if(!s.age&&!news)s.core.told=q.news=frame+1
    return true
  }
  const lively=new WeakSet() // crowds that have changed after all: parked cars beside the road
  let killed=0,tick=0,left=0,turned=-1,look=0,found=0,chosen=null
  const ballOf=o=>o.boundingSphere!==undefined?(o.boundingSphere===null&&o.computeBoundingSphere?.(),o.boundingSphere):(o.geometry.boundingSphere||o.geometry.computeBoundingSphere(),o.geometry.boundingSphere)
  // Its record, or null when it cannot have one now.
  function record(s){
    const {object:o,o:r}=s,m=o.material,card=r.one&&drawn(r.one);if(!card)return null
    const moves=o.row>=0,q=ballOf(o);let radius=o.frustumCulled&&q&&q.radius>=0?q.radius:Infinity,middle=null,slot=null,at=null
    if(moves){
      // (The core sends its place itself where that is all there is to send; else it is followed here: draw().)
      if(!s.bones&&!o.isInstancedMesh&&(at=matrixOf(s.q))){slot=s.q.moved?backend.get(s.q.place).slot:null;if(!slot)at=null}
      if(q)middle=[q.center.x,q.center.y,q.center.z]
    }else if(q){ball.copy(q).applyMatrix4(o.matrixWorld);middle=[ball.center.x,ball.center.y,ball.center.z];if(radius!==Infinity)radius=ball.radius}
    return {...card,material:m.id,id:o.id,row:moves?o.row:-1,middle,radius,passes:PICTURE,slot,matrix:at?.matrix,turn:at?.turn}
  }
  // One that has settled the old way: whether it is the core's from the next picture on.
  function take(s,item,ctx){
    if(!stats.on||s.core)return false
    if(left<1)return no('many',s)
    if(item.group||item.groupOrder||item.renderOrder<0)return no('order',s)
    const {object:o}=s,m=o.material
    if(s.odd)return no('odd',s)
    if(!s.o||s.o.context!==ctx)return no('context',s)
    if(!s.calm)return no('restless',s)
    if(m.transparent||!m.depthTest||!m.depthWrite||m.depthFunc!==T.LessEqualDepth)return no('material',s)
    if(o.layers.mask!==1||o.children.length&&o.userData.byBox)return no('box',s)
    if(!within(o))return no('outside',s)
    if(!suits(s.o,plain))return no('hook',s)
    if(o.row<0&&o.matrixAutoUpdate)return no('rowless',s)
    const r=record(s);if(!r)return no(o.isSkinnedMesh?'figure':o.row>=0?'numbers':'card',s)
    // loose: which of its instances there are changes, so where they are is asked for each picture.
    const loose=!!o.isInstancedMesh&&(!!o.crowds||lively.has(o)||o.instanceMatrix.usage!==T.StaticDrawUsage);if(loose)r.radius=Infinity
    r.renderOrder=item.renderOrder
    const n=store.add(r);if(n<0)return no('size',s)
    s.core={n,version:s.o.one.version,row:o.row,slot:!!r.slot,at:all.length,follow:!r.slot&&(o.row>=0||loose),loose,told:wear(m).news,order:item.renderOrder};of[n]=s;all.push(s)
    spots.core[spotOf(o)]=1;o.cored=true;left--;stats.taken++;stats.records=all.length
    return true
  }
  function drop(s,why){
    const c=s.core;if(!c)return
    store.take(c.n);of[c.n]=undefined;s.core=null;s.age=0;s.bundle=null
    const last=all.pop();if(last!==s){all[c.at]=last;last.core.at=c.at}
    // (Its block here has the place it had when it came to the core: whoever writes it next writes all of it.)
    if(c.slot){const {place,slots,turn}=s.q;if(slots.length)place.values[slots[0].at]=NaN;if(turn)place.values[turn.at]=NaN}
    const {object:o}=s;spots.core[spotOf(o)]=0;o.cored=false
    if(c.row<0)keep.stale[keep.part(o)]=1
    stats.dropped++;stats.records=all.length;if(why){stats.why[why]=(stats.why[why]||0)+1;stats.who?.('- '+why,o)}
  }
  const no=(why,s)=>{stats.refused[why]=(stats.refused[why]||0)+1;stats.who?.(why,s.object);return false}
  const forget=()=>{while(all.length)drop(all[all.length-1])}
  hooks.rowed=o=>{const s=o.cored?inside.states.get(o):null;if(s?.core)drop(s,'row')}
  // As it was when three.js last drew it, but for its place.
  // (whole: also whether the card still has what it is drawn from: a quarter of them in each picture, and everything when some of it was thrown away.)
  function same(s,o,whole){
    if(s.core.follow){const g=o.geometry;return s.material===o.material&&s.geometry===g&&s.version===o.material.version&&s.points===g.attributes.position&&s.index===g.index&&s.takes===o.receiveShadow&&o.renderOrder===s.core.order}
    const m=o.material,g=o.geometry,d=g.drawRange,p=g.attributes.position,x=g.index
    if(s.material!==m||s.geometry!==g||s.version!==m.version||s.points!==p||s.index!==x||s.takes!==o.receiveShadow||s.from!==d.start||s.range!==d.count||s.count!==o.count||s.pointed!==p?.version||s.indexed!==x?.version||o.standShare!==s.share)return false
    if(s.crowd){const i=o.instanceMatrix,c=o.instanceColor,f=g.attributes.standFade;if(s.placed!==i.version||s.coloured!==(c?c.version:0)||f&&s.faded!==f.version)return false}
    return !whole||s.o.one.version===s.core.version&&inside.same(s.o)
  }
  const stands=(at,e)=>{for(let i=0;i<16;i++)if(at[i]!==e[i])return false;return true}
  // What stands is looked at by turns, all of it when any kept thing may have been moved.
  function round(){
    const whole=turned!==walks.turned;turned=walks.turned
    for(let k=whole?all.length:Math.ceil(all.length/ROUND);k--;){
      if(++look>=all.length)look=0
      const s=all[look];if(!s)return
      const {object:o}=s
      if(s.core.row<0&&(o.row>=0||o.matrixAutoUpdate||!stands(s.at,o.matrixWorld.elements)))drop(s,'moved')
      else if(!within(o))drop(s,'gone')
    }
  }
  const within=o=>{for(;o;o=o.parent)if(o===scene)return true;return false}
  // For the picture seen by this camera: what of the core's is in it. Before the search for the rest (draw-list.js).
  function begin(camera){
    left=NEW;found=0
    if(!stats.on||!rows.live()){if(all.length)forget();return stats.on&&rows.live()}
    round()
    if(!all.length)return true
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
    for(let i=0;i<6;i++){const p=frustum.planes[i];planes[i*4]=p.normal.x;planes[i*4+1]=p.normal.y;planes[i*4+2]=p.normal.z;planes[i*4+3]=p.constant}
    found=stats.chosen=store.choose(rows.address(),planes,{mask:PICTURE});stats.hidden=0
    if(!found)return true
    // (Kept: letting go of one while they are looked at does not move the list.)
    const gone=inside.killed(),every=gone!==killed;killed=gone;tick++
    chosen=store.chosen;const {skip}=store
    for(let i=0;i<found;i++){
      const s=of[chosen[i]];if(!s){skip[i]=1;continue}
      const {object:o}=s,lost=spots.gone[o.spot];let shown=lost!==spots.turn&&lost!==-spots.turn&&o.visible&&o.material.visible
      for(let a=o.parent;shown&&a!==scene;a=a.parent){if(!a){drop(s,'gone');shown=false;break}if(!a.visible||a.children===none)shown=false}
      if(!shown){skip[i]=1;stats.hidden++;continue}
      if(!same(s,o,every||(i+tick&3)===0)){if(s.crowd)lively.add(o);drop(s,'other');skip[i]=1;continue}
      if(o.userData.byBox&&boxOutside(o,planes)){skip[i]=1;stats.hidden++;continue}
      if(s.core.loose){
        const q=o.frustumCulled?ballOf(o):null
        if(!o.count||q&&!frustum.intersectsSphere(ball.copy(q).applyMatrix4(o.matrixWorld))){skip[i]=1;stats.hidden++}
      }
    }
    return true
  }
  // The things of this picture as a list after all: it goes elsewhere than the last one.
  function back(list){
    const more=list.slice()
    if(found){const {skip}=store;for(let i=0;i<found;i++){const s=of[chosen[i]];if(s&&!skip[i]){const o=s.object;more.push({id:o.id,object:o,geometry:o.geometry,material:o.material,groupOrder:0,renderOrder:0,z:0,group:null,clippingContext:null})}}}
    found=0;forget();return more
  }
  // One of them for three.js's list, which it passes over when it is empty.
  function one(to){
    if(!found)return false
    const {skip}=store;for(let i=0;i<found;i++){const s=of[chosen[i]];if(s&&!skip[i]){const o=s.object;to.push(o,o.geometry,o.material,0,0,null,null);return true}}
    return false
  }
  // Into the pass. asked: whether the block all share has been sent for this picture; answers whether it has now.
  function draw(ctx,frame,turns,asked){
    stats.drawn=stats.words=0
    if(!found)return asked
    let {skip}=store;const {info}=renderer,at=backend.get(ctx),pass=at.currentPass
    for(let i=0;i<found;i++){
      if(skip[i])continue
      const s=of[chosen[i]],{object:o}=s;let r=s.o.one
      if(s.hook)o.onBeforeRender()
      const turn=!asked||(frame+s.slot)%turns===0
      if(s.core.follow){
        const is=inside.look(s,o,o.material,o.geometry)
        if(is===inside.OTHER){skip[i]=1;late.push(s);continue}
        if(is!==inside.STANDS)inside.send(s,asked)
        else if(turn)inside.ask(s)
        if(turn||is!==inside.STANDS)asked=true
        // (How many there are, or a larger buffer for them.)
        if(turn||is!==inside.STANDS||(i+tick&3)===0)r=inside.noted(s.o)
        if(!r||!r.count||!r.instances){skip[i]=1;continue}
        if(r.version!==s.core.version){
          s.core.version=r.version;const now=record(s);if(s.core.loose&&now)now.radius=Infinity;if(now)now.renderOrder=s.core.order
          if(!now||!store.change(s.core.n,now)){skip[i]=1;late.push(s);continue}
          if(!skip.length)({skip}=store)
          if(!chosen.length)({chosen}=store)
        }
      }else if(s.core.row<0){
        if(!asked){asked=true;s.age=1;inside.ask(s)}
        else asks(s,frame,turns)
      }
      else if(turn){
        asked=true;inside.renew(s)
        const m=matrixOf(s.q);if(!m){skip[i]=1;late.push(s)}
      }
      info.update(o,r.count,r.instances);stats.drawn++
    }
    backend.playOnes?.(at)
    store.sort(null,{scene:rows.address(),eye:view.elements})
    store.place(null,rows.address(),places)
    const words=store.write(pass.$??0);stats.words=words.length
    if(pass.orders)pass.orders(words);else play(pass,words,words.length,store.name.things)
    at.currentSets={attributes:{},bindingGroups:[],pipeline:null,index:null}
    for(const s of late){inside.draw(s);drop(s,'numbers')}
    late.length=0
    return asked
  }
  const late=[]
  return {stats,take,begin,back,one,draw,forget,has:s=>!!s.core}
}
