// own/standing.js (B2299, docs/own-renderer.md): what stands still, as recordings. draw-list.js chooses it in parts, once in some pictures (keep-rules.js), and hands
// over what it chose; a part's things go into a recording for each square of the city (squares.js), and until the part is chosen anew the recording is played
// whole: none of its things is looked for, asked or drawn by itself. The same for the sun's farther maps (csm.js). It answers draw-list.js and csm.js: on, steady(), castSteady(), one().
//
// A recording holds from any place, as the camera and the shared values lie in one place on the card for each kind of pass (frame.js fixed). It is thrown away
// - when something of its things has changed that is seen by a glance, looked at in every picture (steady): hidden, taken away, another material …;
// - when a buffer or a picture it draws with goes or is replaced: the store says so at once (store.watch);
// - when a thing asked by turns, ROUND pictures for all, draws otherwise than it was recorded.
// A thing that changed is restless and drawn by itself for CALM pictures, twice as long each time it changes again (a tree one walks past changes twice).
import * as T from '../kit/three.js'
import {squareOf,cellOf,arrange,union,KEPT} from '../squares.js'
const plain=T.Object3D.prototype
export const EVERY=4 // pictures: how often the materials' numbers are read, a part or map at a time
export const CALM=150,LONGEST=4800
export const ROUND=96,IDLE=600 // IDLE: pictures after which a square that nobody asked for is let go

// scene: the game's. keep: keep-rules.js. drawn(at,item,scene,camera,pass): draws one thing and answers its state if it went with its own program and from its kept
// place. encoder(to): one for a recording into such a target. fresh(at): the pass knows nothing of what a recording has set.
// numbers(s,to), renew(s): what a thing (its state with its object) has of its material, for a glance; sent anew.
export function standing({scene,keep,store,info,drawn,numbers,renew,encoder,fresh}){
  const stats={on:true,recorded:0,played:0,renewed:0,kept:0,asked:0,restless:0,dropped:0},pictures=new Map(),maps=new Map(),every=[]
  const parts=Array.from({length:keep.ids.length},(_,turn)=>({turn,back:[],held:[],above:[],cells:[],lost:false,looks:new Map()}))
  let key='',lists=[],askPart=0,askAt=0,round=0

  // ---- what a recording draws with ----
  const users=new Map() // by the card's thing: the squares recorded with it
  const uses=(thing,cell)=>{
    let l=users.get(thing);if(l===undefined)users.set(thing,l=[])
    if(l[l.length-1]!==cell&&!l.includes(cell)){if(l.length>63){let n=0;for(const c of l)if(c.bundle)l[n++]=c;l.length=n}l.push(cell)}
  }
  store.watch(thing=>{const l=users.get(thing);if(l===undefined)return;users.delete(thing);for(const c of l)lose(c)})
  function lose(c){if(!c.bundle)return;c.bundle=null;c.uses++;stats.dropped++;if(c.kept)c.of.lost=true}

  // ---- squares ----
  const cellIn=(all,at)=>{let c=all.get(at);if(!c){all.set(at,c=cellOf());c.all=all;c.at=at;c.of=null;every.push(c)}return c}
  // Those long left are let go, a few looked at in each picture.
  function clean(){
    for(let k=Math.ceil(every.length/120);k--&&every.length;){
      if(round>=every.length)round=0
      const c=every[round]
      if(!c.kept&&info.frame-c.seen>IDLE){lose(c);c.members.length=c.loose.length=c.now.length=0;c.all.delete(c.at);const last=every.pop();if(last!==c)every[round]=last}else round++
    }
  }
  const none={x:0,y:0,z:0}
  function squareAt(o){const c=o.geometry.boundingSphere?.center??none,e=o.matrixWorld.elements;return squareOf(e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12],e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14])}
  // Whether a thing can be recorded: it was drawn by itself with all its own, and nothing of it changes from picture to picture.
  const able=(s,item)=>s!==null&&s!==undefined&&!item.group&&!(s.restless>info.frame)&&s.drawn&&s.pipes[0]?.ready&&s.own!==null&&s.own.moved===0&&s.own.used>=0&&!s.own.each&&!item.object.isSkinnedMesh&&item.object.onBeforeRender===plain.onBeforeRender&&item.object.onAfterRender===plain.onAfterRender
  // How a thing was recorded, and whether it would be drawn the same way now. (Drawn into nothing: what of it has another version is sent on the way.)
  function mark(s){
    const m=[s.pipes[0],s.things,s.own?.place,s.numbers.r?.gpu,s.count,s.first,s.many];for(let i=0;i<s.program.attributes.length;i++)m.push(s.corners[i]?.r?.gpu,s.corners[i]?.of)
    return m
  }
  const alike=(a,b)=>{if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true}
  const NOWHERE={setPipeline(){},setBindGroup(){},setVertexBuffer(){},setIndexBuffer(){},draw(){},drawIndexed(){}}
  const at=(gpu,from)=>({pass:true,gpu,pipeline:null,things:null,head:false,index:null,corners:[],froms:[],eye:from.eye,common:from.common})
  const item={id:0,object:null,geometry:null,material:null,groupOrder:0,renderOrder:0,z:0,group:null,state:null}
  function again(where,s,from,camera,pass){
    item.object=s.object;item.geometry=s.object.geometry;item.material=s.object.material;item.state=s.state
    try{return drawn(where,item,from,camera,pass)}finally{item.object=item.geometry=item.material=item.state=null}
  }
  // What tells at a glance that a thing is as it was recorded.
  function note(q){
    const {object:o}=q,g=q.geometry=o.geometry,m=q.material=o.material,i=q.instances=o.instanceMatrix??null,f=q.fade=o.isInstancedMesh?g.attributes.standFade:undefined
    q.version=m.version;q.seen=m.visible;q.count=o.count;q.range=g.drawRange.count;q.placed=i?.version;q.faded=f?.version;q.share=o.standShare
  }
  function stood(q){
    const {object:o,material:m,geometry:g,instances:i,fade:f}=q
    return o.material===m&&m.version===q.version&&m.visible===q.seen&&o.geometry===g&&o.count===q.count&&g.drawRange.count===q.range&&(i===null||o.instanceMatrix===i&&i.version===q.placed)&&(f===undefined||f.version===q.faded)&&o.standShare===q.share
  }
  function record(cell,into,from,camera,pass){
    const r=info.render,{drawCalls,triangles,calls,points,lines}=r,put=()=>{r.drawCalls=drawCalls;r.triangles=triangles;r.calls=calls;r.points=points;r.lines=lines}
    let list=union(cell,KEPT),done,gpu
    // (One that would not go with its own program after all is left out, and the others are recorded without it.)
    for(let tries=3;tries--;list=done){
      put();gpu=encoder(pass.to);const where=at(gpu,into);done=[]
      for(const q of list)if(again(where,q,from,camera,pass)===q.state)done.push(q)
      if(done.length===list.length)break
      gpu.finish();gpu=null
    }
    cell.loose.length=0
    if(!gpu||!done.length){put();for(const q of cell.now)cell.loose.push(q);cell.bundle=null;cell.members=[];return}
    cell.members=done;cell.bundle=gpu.finish();cell.calls=r.drawCalls-drawCalls;cell.triangles=r.triangles-triangles;put()
    for(const q of done){
      const h=q.how=mark(q.state);if(h[1])uses(h[1],cell);if(h[3])uses(h[3],cell);for(let i=7;i<h.length;i+=2)if(h[i])uses(h[i],cell)
      q.bundle=cell.bundle;note(q)
    }
    stats.recorded++
  }
  // The things of a part are all there when it is chosen: a member that is not asked for now only lies outside the picture, or it is hidden or gone.
  const frustum=new T.Frustum(),view=new T.Matrix4(),ball=new T.Sphere();let lookedBy=null
  function outside(q){
    const {object:o}=q;if(!o.frustumCulled||o.matrixAutoUpdate||!within(o)||!stood(q))return false
    const around=o.boundingSphere!==undefined?o.boundingSphere:o.geometry.boundingSphere;if(!around)return false
    if(lookedBy.done===false){lookedBy.done=true;frustum.setFromProjectionMatrix(view.multiplyMatrices(lookedBy.camera.projectionMatrix,lookedBy.camera.matrixWorldInverse),lookedBy.camera.coordinateSystem,lookedBy.camera.reversedDepth)}
    return !frustum.intersectsSphere(ball.copy(around).applyMatrix4(o.matrixWorld))
  }
  const within=o=>{for(;o;o=o.parent)if(o===scene)return true;return false}
  function settle(cell,list,into,from,camera,pass){
    cell.seen=info.frame;if(lookedBy?.camera!==camera||lookedBy.frame!==info.frame)lookedBy={camera,frame:info.frame,done:false}
    if(arrange(cell,outside,0))record(cell,into,from,camera,pass)
    // What did not get into it goes back to those drawn by themselves; one that never does is not tried for ever.
    for(const q of cell.now)if(!cell.bundle||q.bundle!==cell.bundle){list.push(q.item);if(++q.misses>8){q.misses=0;unrest(q)}}
    for(const q of cell.now)q.item=null
  }

  // ---- what has to be as it was ----
  function remember(s,out,of,known){
    const {object:o}=s;of.held.push({s,o,out,on:o.parent});if(!out)lookAt(of,s)
    for(let a=o.parent;a&&a!==scene;a=a.parent){const q=known.get(a);if(q){if(out||q.seen)break;q.seen=true}else{const q={a,on:a.parent,seen:!out};known.set(a,q);of.above.push(q)}}
  }
  // The colour, the shine and the like are the material's, and may change without a word: read once for all that have it with the same program. What has
  // changed goes to the places of all of them, and the recordings hold.
  let trial=new Float32Array(64)
  function lookAt(of,s){
    if(!s.state.own.live)return
    const {program,own}=s.state;let by=of.looks.get(s.material);if(!by)of.looks.set(s.material,by=[])
    for(const l of by)if(l.program===program){l.all.push(s);return}
    by.push({program,of:s,all:[s],was:numbers({program,object:s.object},new Float32Array(own.place.view.length))})
  }
  function looked({looks}){
    for(const by of looks.values())for(const l of by){
      const {was}=l,n=was.length;if(trial.length<n)trial=new Float32Array(n*2)
      const now=trial.subarray(0,n);numbers({program:l.program,object:l.of.object},now)
      let same=true;for(let i=0;i<n;i++)if(now[i]!==was[i]){same=false;break}
      if(same)continue
      was.set(now);stats.renewed++
      for(const q of l.all){const s=q.state;renew({program:s.program,own:s.own,object:q.object});s.own.moved=0}
    }
  }
  const unrest=({state:s})=>{if(s.restless>info.frame)return;s.restless=info.frame+Math.min(LONGEST,CALM*2**s.changes++);stats.restless++}
  function same(of){
    const {held,above}=of
    let ok=true
    for(let i=0;i<above.length;i++){const {a,on,seen}=above[i];if(a.parent!==on||a.matrixAutoUpdate||seen&&!a.visible){ok=false;break}}
    for(let i=0;i<held.length;i++){
      const h=held[i],{o}=h
      if(o.parent!==h.on||o.matrixAutoUpdate||!h.out&&!o.visible)ok=false
      else if(!stood(h.s)){unrest(h.s);ok=false}
    }
    if(ok&&held.length&&(info.frame+(of.turn??0))%EVERY===0)looked(of)
    return ok
  }
  stats.steady=stale=>{
    if(!stats.on||!key)return false
    for(let p=0;p<parts.length;p++){const q=parts[p];if(q.lost||!same(q)){stale[p]=1;q.lost=false}}
    return true
  }
  stats.castSteady=c=>c.key!=null&&stats.on&&!c.lost&&same(c)&&c.held.every(({o})=>o.castShadow||o.userData.farShadow)
  stats.now=()=>keep.now===1
  stats.one=()=>{} // (an empty list is drawn here too, with all that is played)
  // One of what is played is asked again.
  function ask(h,into,from,camera,pass){
    if(h.out||!h.s.bundle)return
    stats.asked++
    const r=info.render,{drawCalls,triangles,calls,points,lines}=r
    if(again(at(NOWHERE,into),h.s,from,camera,pass)!==h.s.state||!alike(mark(h.s.state),h.s.how)){unrest(h.s);if(h.s.cell)lose(h.s.cell)}
    r.drawCalls=drawCalls;r.triangles=triangles;r.calls=calls;r.points=points;r.lines=lines
  }
  const seats=new WeakMap() // by the state of a thing for a kind of pass
  function seat(all,item,part,order){
    const s=item.state;let q=seats.get(s)
    if(!q)seats.set(s,q={object:item.object,state:s,cell:null,groupOrder:0,square:squareAt(item.object),part:-2,was:-1,came:0,bundle:null,how:null,item:null,misses:0})
    if(q.part!==part||q.order!==order||q.all!==all){q.part=part;q.order=order;q.all=all;q.bundle=null;q.was=-1;q.cell=cellIn(all,(q.square*16+part)*256+order)}
    q.item=item;return q
  }

  // ---- the picture ----
  // Every one of the recorded as things of the list after all: the pass goes elsewhere than the last one.
  function whole(list){
    const there=new Set(list.opaque.map(i=>i.object))
    for(let p=0;p<parts.length;p++){
      if(!keep.fresh[p])for(const {o,out,s} of parts[p].held)if(!out&&!there.has(o))list.push(o,o.geometry,o.material,s.groupOrder,0,null)
      keep.fresh[p]=keep.stale[p]=1
    }
  }
  const all=c=>{for(const q of c.values())lose(q)}
  // Before the list is sorted. into: {eye, common} of the pass, or null when they do not lie in their own places in this picture.
  stats.before=(list,pass,into)=>{
    if(keep.now!==1||!stats.on)return
    if(pass.key!==key||!into){all(pictures);whole(list);key=into?pass.key:'';keep.now=into?1:0}
  }
  const used=[],orders=new Map()
  // The list without what is played, and what is to be played, by order.
  stats.picture=(list,into,camera,pass)=>{
    if(keep.now!==1||!stats.on||!into)return null
    clean();used.length=0
    for(let q=Math.ceil(stats.kept/ROUND);q--;){
      for(let k=0;k<parts.length&&(askAt>=parts[askPart].held.length||keep.fresh[askPart]);k++){askPart=(askPart+1)%parts.length;askAt=0}
      const h=parts[askPart].held[askAt++];if(!h||keep.fresh[askPart])break
      ask(h,into,scene,camera,pass)
    }
    // (A square lost in this very picture: its part's things are drawn by themselves once more.)
    for(let p=0;p<parts.length;p++)if(parts[p].lost&&!keep.fresh[p])for(const {s,o,out} of parts[p].held)if(!out&&!s.cell.bundle&&o.visible)list.push(o,o.geometry,o.material,s.groupOrder,0,null)
    let n=0;const l=list.opaque
    for(let i=0;i<l.length;i++){
      const item=l[i],{object}=item,part=keep.stands(object)?keep.part(object):-1
      if(part<0||!keep.fresh[part]||!able(item.state,item)){l[n++]=item;continue}
      const q=seat(pictures,item,part,orderOf(item));q.groupOrder=item.groupOrder
      if(!q.cell.now.length){used.push(q.cell);q.cell.by=item;q.cell.order=item.groupOrder;q.cell.then=object.renderOrder;q.cell.of=parts[part]}
      q.cell.now.push(q)
    }
    l.length=n
    for(let p=0;p<parts.length;p++)if(keep.fresh[p]){const k=parts[p];for(const c of k.cells)c.kept=false;k.back.length=k.held.length=k.above.length=k.cells.length=0;k.known=new Map();k.looks.clear();k.lost=false}
    for(const cell of used){
      settle(cell,l,into,scene,camera,pass)
      const k=cell.of
      k.cells.push(cell);cell.kept=true;k.back.push({cell,order:cell.order,then:cell.then})
      if(!cell.bundle){cell.now.length=0;continue}
      for(const s of cell.members){const out=s.was!==cell.uses;remember(s,out,k,k.known);if(!out)keep.settle(s.object)}
      cell.now.length=0
    }
    if(used.length||!lists.length||anew()){
      lists=[];stats.kept=0
      for(const k of parts){stats.kept+=k.held.length;for(const b of k.back)lists.push(b)}
      lists.sort((a,b)=>a.order-b.order||a.then-b.then)
    }
    return lists
  }
  const anew=()=>{for(let p=0;p<parts.length;p++)if(keep.fresh[p])return true;return false}
  // (Few orders are in use: each has its number.)
  function orderOf({groupOrder,renderOrder}){const k=groupOrder+'|'+renderOrder;let n=orders.get(k);if(n===undefined)orders.set(k,n=orders.size);return n}
  const now=[]
  // Plays those up to an order. from: where the last call left off; answers where this one did.
  stats.play=(gpu,where,list,from,order,then)=>{
    let i=from;now.length=0
    for(;i<list.length&&(list[i].order<order||list[i].order===order&&list[i].then<=then);i++){
      const {cell}=list[i];if(!cell.bundle)continue
      now.push(cell.bundle);const r=info.render;r.drawCalls+=cell.calls;r.triangles+=cell.triangles
    }
    if(now.length){gpu.executeBundles(now);fresh(where);stats.played+=now.length}
    return i
  }

  // ---- the sun's farther maps ----
  // c: keep-rules.js castChoice(). Answers what is to be played.
  stats.cast=(list,into,from,camera,pass)=>{
    const c=keep.cast;if(!c||!stats.on)return null
    c.now=into?pass.key:null
    if(!c.anew){
      if(c.lost||c.key!==c.now){ // all of it is drawn from the list after all, and chosen anew the next time
        const there=new Set(list.opaque.map(i=>i.object))
        for(const {o,out} of c.held)if(!out&&!there.has(o))list.push(o,o.geometry,o.material,0,0,null)
        c.at=null;c.play.length=0;return null
      }
      return c.play
    }
    for(const q of c.cells??=[])q.kept=false
    c.looks??=new Map();c.looks.clear()
    c.cells.length=c.held.length=c.above.length=c.play.length=c.loose.length=0;c.lost=false;c.key=c.now
    const there=new Set()
    if(into){
      let mine=maps.get(pass.target);if(!mine)maps.set(pass.target,mine=new Map())
      const l=list.opaque;let n=0;used.length=0
      for(let i=0;i<l.length;i++){
        const item=l[i]
        if(!c.set.has(item.object)||!able(item.state,item)){l[n++]=item;continue}
        const q=seat(mine,item,0,0);if(!q.cell.now.length){used.push(q.cell);q.cell.of=c}
        q.cell.now.push(q)
      }
      l.length=n
      const known=new Map()
      for(const cell of used){
        settle(cell,l,into,from,camera,pass);c.cells.push(cell);cell.kept=true;c.play.push({cell,order:0,then:0})
        if(!cell.bundle){cell.now.length=0;continue}
        for(const s of cell.members){const out=s.was!==cell.uses;remember(s,out,c,known);if(!out)there.add(s.object)}
        cell.now.length=0
      }
    }
    for(const o of c.set)if(!there.has(o))c.loose.push(o)
    return c.play
  }
  stats.forget=()=>{all(pictures);for(const m of maps.values())all(m);users.clear();key=''}
  return stats
}
