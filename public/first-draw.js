// B1732: the first draw of new things, spread over frames. When a finished tile was shown, three.js sent all its
// buffers and textures to the graphics card and set up its vertex arrays in that one frame; a walker's model (350 kB)
// went when it first came near, five to eight of them at once where a crowd stands. Now what is new is rehearsed first
// (first-draw-rules.js has the budget): a few things a frame are handed to the real picture on a stage of their own,
// outside the camera's culling, and drawn as one triangle with the rasterizer off. That goes the whole way of a real
// draw (buffers, textures, vertex arrays of the picture and of the near shadow map, bounds) and leaves no pixel. The
// tile takes the place of its stand-in only after that (city.js), a walker that of its plain figure (unseen.js).
import {T} from './art.js'
import {renderer,scene,w,testApi} from './game.js'
import {isWebGPU} from './renderer-rules.js'
import {cost,fits,budget,parts,tooLong} from './first-draw-rules.js'
import {onParts} from './sign-atlas.js'

const stage=new T.Group();stage.name='first draws'
const none=stage.children,ready=new WeakSet(),known=new WeakSet(),queue=[],on=new Set(),kept=[]
export const stats={things:0,frames:0,waiting:0,late:0,tiles:0,waited:0}
let pictures=0,lastAt=0
// What one mesh sends: the buffers the graphics card does not have yet, and its material's own textures.
function sends(o){
  let buffers=0,bytes=0
  const add=a=>{if(a&&!known.has(a)){known.add(a);buffers++;bytes+=a.array?.byteLength||0}}
  const g=o.geometry
  add(g.index);for(const name in g.attributes)add(g.attributes[name].data||g.attributes[name])
  if(o.isInstancedMesh){add(o.instanceMatrix);add(o.instanceColor)}
  for(const m of Array.isArray(o.material)?o.material:[o.material])for(const k in m){
    const t=m[k]
    if(t?.isTexture&&t.image&&!known.has(t)){known.add(t);bytes+=(t.image.width||0)*(t.image.height||0)*4}
  }
  return {buffers,bytes}
}
// Every shown mesh of these (hidden) groups whose shape was not drawn before, but not the walkers: most of a tile's
// are never seen from near (soon() below); nor the standing cars, drawn by one mesh for all the tiles (tile-join.js).
// Returns a function that says whether they have all been rehearsed.
export function rehearse(...groups){
  if(isWebGPU(renderer))return ()=>true
  const set={left:0},since=performance.now(),first=pictures
  const walk=o=>{
    if(!o.visible||o.userData.walker||o.userData.join?.startsWith('car '))return
    if((o.isMesh||o.isLine||o.isPoints)&&!ready.has(o.geometry)){
      ready.add(o.geometry);set.left++;queue.push({o,set,ms:cost(sends(o))})
    }
    for(const c of o.children)walk(c)
  }
  for(const g of groups)for(const c of g.children)walk(c)
  return ()=>{
    const ms=performance.now()-since,late=set.left>0
    if(late&&!tooLong(ms,pictures-first))return false
    if(late)stats.late++
    stats.tiles++;stats.waited+=ms;return true
  }
}
// A street walker's own mesh: whether it can be drawn without a hitch; soon() puts it in the queue before the tiles'
// things (first: before the other walkers too); drawn() says it has been drawn as it is.
export const rehearsed=mesh=>ready.has(mesh.geometry)||isWebGPU(renderer)
export const drawn=mesh=>{ready.add(mesh.geometry)}
const asked=new WeakSet()
export function soon(mesh,first){
  if(asked.has(mesh.geometry)||isWebGPU(renderer))return
  asked.add(mesh.geometry)
  const q={o:mesh,set:null,ms:cost(sends(mesh))}
  if(first)queue.unshift(q)
  else{let i=0;while(i<queue.length&&!queue[i].set)i++;queue.splice(i,0,q)}
}
const done=q=>{ready.add(q.o.geometry);if(q.set)q.set.left--}
// Whether a queued thing is drawn as it is by now, so there is nothing left to do: a walker that was, the walkers' and
// cars' stand-ins once they stand in, a thing gone from the scene, a shown tile's thing in the camera's view. A tile
// shown before its turn (behind the loading screen, or the player was there already) sends what is out of view later,
// after those that wait: it is there when one turns round.
function over(q,view){
  const {o,set}=q
  if(!set&&(ready.has(o.geometry)||o.isInstancedMesh&&o.visible&&o.count))return true
  let shown=true,top=o
  while(top.parent){top=top.parent;shown&&=top.visible}
  if(top!==scene){
    if(!set)asked.delete(o.geometry) // a walker that has gone may come again
    return true
  }
  q.shown=!!set&&shown
  return q.shown&&o.visible&&view.intersectsObject(o)
}
// The next things of the queue, as many as the budget has room for.
function pick(view,most){
  const now=[];let sum=0
  while(queue.length){
    const q=queue[0]
    if(over(q,view)){queue.shift();if(q.set)done(q);continue}
    if(q.shown&&!q.late){q.late=true;queue.push(queue.shift());continue}
    if(!fits(sum,q.ms,now.length,most))break
    sum+=q.ms;now.push(queue.shift())
  }
  return now
}
// Draws the picture (unseen.js show()) with what is due on the stage. view: the camera's frustum.
export function withFirst(render,view){
  const at=performance.now(),most=budget(at-lastAt);lastAt=at
  stats.waiting=queue.length;pictures++
  if(!queue.length||w.game)return render()
  const now=pick(view,most)
  if(!now.length)return render()
  if(!stage.parent)scene.add(stage)
  const list=now.map(q=>q.o),shown=new Set(now.filter(q=>q.shown).map(q=>q.o)),gl=renderer.getContext(),direct=renderer.renderBufferDirect
  // Without what hangs on them, which would be drawn in earnest: it has its own turn.
  kept.length=0
  for(const o of list){on.add(o);kept.push(o.frustumCulled,o.visible,o.children);o.frustumCulled=false;o.visible=true;o.children=none}
  stage.children=list
  // Three corners of one instance with the rasterizer off; everything a draw needs is set up as for the whole. A shown
  // thing out of view may still cast into the picture: its shadow (drawn without a scene) is drawn as it is.
  renderer.renderBufferDirect=function(camera,scene,geometry,material,o,group){
    if(!on.has(o)||!scene&&shown.has(o))return direct.call(this,camera,scene,geometry,material,o,group)
    const range=geometry.drawRange,{start,count}=range,many=o.count
    if(group)range.start=group.start
    range.count=Math.min(count,3);if(o.isInstancedMesh)o.count=Math.min(many,1)
    gl.enable(gl.RASTERIZER_DISCARD)
    try{direct.call(this,camera,scene,geometry,material,o,group)}
    finally{gl.disable(gl.RASTERIZER_DISCARD);range.start=start;range.count=count;if(o.isInstancedMesh)o.count=many}
  }
  try{render()}finally{
    renderer.renderBufferDirect=direct;stage.children=none
    list.forEach((o,i)=>{o.frustumCulled=kept[3*i];o.visible=kept[3*i+1];o.children=kept[3*i+2]});on.clear();kept.length=0
    for(const q of now)done(q)
    stats.things+=now.length;stats.frames++
  }
}
// The sign atlas (sign-atlas.js): only the changed parts of a page that is on the graphics card already are sent, not
// its 4 MB again. A texture three.js has never seen, over the same pixels, is what it copies them from.
const twins=new WeakMap(),box=new T.Box2(),at=new T.Vector2()
onParts((tex,list)=>{
  if(!renderer||isWebGPU(renderer)||!renderer.properties.get(tex).__webglTexture||w?.game)return false
  let from=twins.get(tex)
  if(!from){const {data,width,height}=tex.image;from=new T.DataTexture(data,width,height,tex.format,tex.type);twins.set(tex,from)}
  const some=parts(list)
  some.forEach(([x,y,w,h],i)=>{
    tex.generateMipmaps=i===some.length-1 // once, after the last
    box.min.set(x,y);box.max.set(x+w,y+h);renderer.copyTextureToTexture(from,tex,box,at.set(x,y))
  })
  return true
})
testApi({first:{stats,get queue(){return queue.length}}})
