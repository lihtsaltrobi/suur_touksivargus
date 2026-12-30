// B1686: the shader programs of the states the game switches to while playing, made ahead. A material gets a new
// program when something its program depends on changes: the skylight's tier (skylight.js, the probe and the sky's map
// on the better graphics tiers) recompiled every lit material of the city at once, and the first frame that drew them
// waited for the graphics driver, 7 to 29 s on an AMD 780M (getProgramInfoLog/getUniforms in the profile).
// Each such state registers a variant: apply() puts the scene in that state and returns the undo. compileAs() has
// three.js make every material's program for it (renderer.compile walks the scene, invisible parts too) and puts the
// scene back; the driver then builds the programs in the background (KHR_parallel_shader_compile), and three.js keeps
// them by key, so the switch later finds them made. ahead() does all the variants once the loading screen has
// lifted (loading.js); a switch during play also waits for its programs before it happens (skylight.js).
import {WebGLRenderTarget,MeshDepthMaterial,Object3D} from './kit/shaded.js'
import {renderer,scene,camera,testApi} from './game.js'
import {isWebGPU,makesAhead} from './renderer-rules.js'
import {firstPicture} from './gpu-patient.js'
import {pending,settled,built,combos,kindOf,madeAs,relit,meet,castSide} from './precompile-rules.js'

const variants=[]
export const stats={variants:0,programs:0,met:0,ms:0,readyMs:0,runs:[]}
// name: for the log; apply(): sets the state and returns the undo, or null when it does not apply now. alone: compiled
// only in the state in use, not combined with the others (precompile-rules.js combos). asked: not at the loading screen but
// when the game is about to switch (prepare()).
export const variant=(name,apply,{alone=false,asked=false}={})=>{variants.push({name,apply,alone,asked})}
// Sets each state of applies in turn (the undos run backwards), or none if one does not apply now.
function all(applies){
  const undos=[]
  for(const apply of applies){
    const undo=apply()
    if(!undo){for(const u of undos.reverse())u();return null}
    undos.push(undo)
  }
  return ()=>{for(const u of undos.reverse())u()}
}
// The programs the scene's materials have for the state apply() sets; returns ready(), true once the driver has built
// them all (or after late ms, or when a program was released meanwhile).
export function compileAs(apply,late=8000){
  if(isWebGPU(renderer))return ()=>true
  const t0=performance.now(),before=renderer.info.programs.length,programs=new Set()
  const undo=apply()
  if(!undo)return ()=>true
  try{
    const only={traverse:fn=>scene.traverse(o=>{if(relit(o.material))fn(o)}),traverseVisible(){}}
    for(const m of renderer.compile(only,camera,scene)){
      const q=renderer.properties.get(m).currentProgram
      if(q)programs.add(q)
    }
  }finally{undo()}
  stats.programs+=Math.max(0,renderer.info.programs.length-before);stats.ms+=performance.now()-t0
  const until=performance.now()+late,from=performance.now()+quiet,list=[...programs]
  return ()=>{const now=performance.now();return now>=from&&settled(list,now,until)}
}
// B1686: how long after making programs nothing asks the driver whether they are built. Each ask is a round trip to
// the browser's graphics process, which first translates the new shaders queued before it: asked at once, the frame
// waited for all of them (getProgramParameter, 0.6 s in the profile of a tier switch).
export const quiet=300
// B1837: a thing that changes its material while it is looked at (see-through.js, the trees' swap in grove.js) used to
// make the new program in the frame that first drew it, and the whole game stood still for the driver, 0.3 to 1.3 s on
// an AMD 780M. drawable(pairs), of [mesh, the material it will have], has the programs made in the background and
// returns ready(): until it says true the mesh keeps what it has. Null when nothing has to be waited for: a copy
// (userData.seeThrough: its original) of a kind made before shares that one's program.
// B1982: under WebGPU the same: [mesh, material, geometry it will have], drawn beforehand without a trace (webgpu-ahead.js). A tree that
// turned see-through was gone until its copy had a program, whose text was put together in one picture (23 ms).
export const readied=pairs=>renderer.bundles?.ahead?.add(pairs.map(([object,material,geometry=object.geometry])=>({object,material,geometry})),undefined,undefined,true)??null
// B2322: the program of each kind of thing there is in the scene, seen or not: a puff of smoke, a sticker, a sign that only comes later was left out of the
// picture until its own was there, up to a second. pairs: just these, [object, material, geometry]. Only the programs: nothing goes to the card.
const plain=scene=>scene.onBeforeRender
export function kinds(pairs=null,wait=8000){
  const {ahead}=renderer.bundles??{};if(!ahead||!renderer.isOwnRenderer||renderer.backend.device.halts)return null
  const seen=new Set(),list=(pairs??[]).map(([object,material,geometry=object.geometry])=>({object,material,geometry,bare:true})),none=Object3D.prototype.onBeforeRender
  if(!pairs)scene.traverse(o=>{
    if(!(o.isMesh||o.isLine||o.isSprite)||o.isBatchedMesh||o.onBeforeRender!==none||!o.geometry?.attributes.position)return
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m||m.visible===false)continue
      const key=[m.id,o.receiveShadow,!!o.isInstancedMesh,!!o.instanceColor,!!o.isSkinnedMesh,...Object.keys(o.geometry.attributes)].join()
      if(!seen.has(key)){seen.add(key);list.push({object:o,material:m,geometry:o.geometry,bare:true})}
    }
  })
  if(!pairs)stats.kinds=list.length
  return ahead.add(list,wait,undefined,true)
}
// The same once the game is on: what was not there in time behind the loading screen (a slow net can use up all of its time) and what has come since,
// a little in each picture. (Asked after, or the queue lets it go.)
export function kindsLater(wait=30000){
  const ready=kinds(null,wait);if(!ready)return
  const ask=()=>{if(!ready())setTimeout(ask,250)}
  ask()
}
const made=new WeakMap() // original material -> kind of mesh -> ready(), null once its program is there
export function drawable(pairs,late=20000){
  if(isWebGPU(renderer))return null
  const fresh=[],waits=new Set()
  for(const pair of pairs){
    const [o,m]=pair,of=m.userData.seeThrough||m,kind=madeAs(o,m)
    if(!made.has(of))made.set(of,new Map())
    const kinds=made.get(of),ready=kinds.get(kind)
    if(ready===undefined)fresh.push([o,m,kinds,kind]),kinds.set(kind,null)
    else if(ready&&!ready())waits.add(ready)
    else kinds.set(kind,null)
  }
  if(fresh.length){
    const had=fresh.map(([o])=>o.material),before=renderer.info.programs.length
    try{
      for(const [o,m] of fresh)o.material=m
      renderer.compile({traverse:fn=>{for(const [o] of fresh)fn(o)},traverseVisible(){}},camera,scene)
    }finally{fresh.forEach(([o],i)=>{o.material=had[i]})}
    if(renderer.info.programs.length>before){
      const programs=fresh.map(([,m])=>renderer.properties.get(m).currentProgram),from=performance.now()+quiet,until=from+late
      const ready=()=>{const now=performance.now();return now>=from&&settled(programs,now,until)}
      for(const [,,kinds,kind] of fresh)kinds.set(kind,ready)
      waits.add(ready)
    }
  }
  return waits.size?()=>!pending([...waits]):null
}
// B1837: the programs of what the scene holds now, made behind the loading screen while the tiles are still being built.
// The first drawn frame used to ask for all of them at once, after the variants had filled the driver's queue: with an
// empty shader cache it stood still for up to 10 s. add() makes those of what has come since; ready() is true once the
// driver has built every program made so far and each has had its first questions (precompile-rules.js meet).
// B1674: under WebGPU they are made by drawing it (gpu-patient.js); draws(): whether this frame should.
const met=new WeakSet()
// B1982: programs that no mesh of the scene has and play needs within seconds: the passes over the picture, the hand with the
// phone. make() asks for them (renderer.compile); off(make) with a picture as the target, which is part of the program:
// it is given other colours than the screen.
const passes=[];let flat=null
export const early=make=>{passes.push(make)}
export function off(make){
  const target=renderer.getRenderTarget()
  renderer.setRenderTarget(flat??=new WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:false}))
  try{make()}finally{renderer.setRenderTarget(target)}
}
// B1674: the same for where a jump lands; WebGL needs none (null): the things of a new place have programs made before.
export const elsewhere=()=>isWebGPU(renderer)?firstPicture():null
export function current(){
  if(isWebGPU(renderer)){
    const first=firstPicture();let asked=!makesAhead(renderer),rest=null
    // B2299: our own renderer makes the passes that play begins with later too: the first fast ride stood still for 0.15 s on an Xbox.
    return {...first,draws:()=>first.draws()||!!rest&&!rest(),ready:()=>{
      if(!first.ready())return false
      if(asked)return (!rest||rest())&&first.ready()
      asked=true;renderer.smoothCanvas(false);for(const make of passes)make()
      rest=kinds()
      return false
    }}
  }
  let from=0,soon=false
  const make=f=>{const n=renderer.info.programs.length;f();if(renderer.info.programs.length>n)from=performance.now()+quiet}
  // The states met within seconds of play in the light in use (the cross-fade of the figures and the cars), once the
  // rest is built.
  const near=()=>{for(const v of variants)if(v.alone)compileAs(v.apply);for(const make of passes)make()}
  return {
    draws:()=>false,
    add(){make(()=>{renderer.compile(scene,camera);casts(scene)})},
    ready:()=>performance.now()>=from&&renderer.info.programs.every(built)&&(soon||(soon=true,make(near),performance.now()>=from))&&meet(renderer.info.programs,met,q=>{q.getUniforms();q.getAttributes();stats.met++}),
  }
}
// B1837: the program a thing's shadow is drawn with, when it has a depth material of its own (customDepthMaterial: the
// walls' 3D parts, the trees, the standing cars). renderer.compile() makes only the picture's, so the first one to reach
// the shadow map had its made in the frame, 0.05 to 0.5 s. Made here for what is under root, one of each kind; returns
// the materials to wait for (unseen.js warm). The shadow pass draws without a scene (no fog, no environment) and into a map:
// another colour space and no tone mapping, so a target is set here too.
// B1982: and those of all the rest. three.js draws them with a depth material of its own (WebGLShadowMap, a plain
// MeshDepthMaterial with the thing's side; its picture only where that cuts holes, patient.js); one just like it here has
// the same programs.
const cast=new WeakMap(),simple=new MeshDepthMaterial()
let bare=null,map=null
export function casts(root){
  if(isWebGPU(renderer))return []
  const fresh=[]
  root.traverse(o=>{
    if(!o.castShadow||!o.material||!(o.isMesh||o.isPoints||o.isLine)||Array.isArray(o.material))return
    const m=o.customDepthMaterial||simple,q=o.material
    if(m===simple&&(q.displacementMap||q.clipShadows))return
    const side=castSide(q),kind=kindOf(o)+side+(m===simple?[q.alphaTest>0&&!!q.map&&q.map.channel,q.alphaTest>0&&!!q.alphaMap&&q.alphaMap.channel,q.alphaTest>0]:'')
    if(!cast.has(m))cast.set(m,new Set())
    if(cast.get(m).has(kind))return
    cast.get(m).add(kind);fresh.push([o,m,side])
  })
  if(!fresh.length)return []
  bare??=Object.create(scene,{fog:{value:null},environment:{value:null}})
  const target=renderer.getRenderTarget()
  renderer.setRenderTarget(map??=new WebGLRenderTarget(1,1))
  try{
    for(const [o,m,side] of fresh){
      const material=o.material,own=m.side
      o.material=m;m.side=side
      if(m===simple&&material.alphaTest>0){m.map=material.map;m.alphaMap=material.alphaMap;m.alphaTest=material.alphaTest}
      try{renderer.compile({traverse:fn=>fn(o),traverseVisible(){}},camera,bare)}finally{o.material=material;m.side=own;if(m===simple){m.map=m.alphaMap=null;m.alphaTest=0}}
    }
  }finally{renderer.setRenderTarget(target)}
  return [...new Set(fresh.map(([,m])=>m))]
}
// Every variant and every combination of them (precompile-rules.js combos), once, after the loading screen has lifted.
// Returns ready(); the count and the time go to the console.
// B1837: a few programs at a time, the next only when the driver has built those: all at once (about 200) they filled
// its queue for seconds, and whatever the picture itself needed meanwhile waited at the end of it with the frame.
// B1984: one at a time. Where the driver translates in the graphics process itself, six to nine at once held the picture
// for up to a second each time (the light switched to another tier: 1.0 to 1.2 s before, 0.4 s after).
const batch=1,mostSteps=160
export function ahead(wanted=variants.filter(v=>!v.asked)){
  if(isWebGPU(renderer)||!wanted.length)return ()=>true
  const t0=performance.now(),before=renderer.info.programs.length
  const together=wanted.filter(v=>!v.alone)
  // Those of the light in use first: they are the likeliest to be wanted soon.
  const sets=[...wanted.filter(v=>v.alone).map(v=>[v]),...combos(together.length).map(set=>set.map(i=>together[i]))]
  const names=sets.map(vs=>vs.map(v=>v.name).join('+'))
  stats.variants=sets.length
  let done=false,ms=0,longest=0,at=0,steps=0,from=0,seen=new Set()
  const ready=()=>{
    if(done)return true
    if(performance.now()<from||!renderer.info.programs.every(built))return false
    if(at<sets.length){
      const t=performance.now(),undo=all(sets[at].map(v=>v.apply)),alone=sets[at][0].alone
      let left=false
      if(undo)try{left=some(seen,batch,alone)}finally{undo()}
      if(!left||++steps>=mostSteps){at++;steps=0;seen=new Set()}
      const took=performance.now()-t;ms+=took;longest=Math.max(longest,took);from=performance.now()+quiet
      return false
    }
    done=true;stats.readyMs=Math.round(performance.now()-t0)
    const run={variants:names,programs:renderer.info.programs.length-before,compileMs:Math.round(ms),longestMs:Math.round(longest),readyMs:stats.readyMs}
    stats.programs+=run.programs;stats.ms+=ms;stats.runs.push(run)
    console.info(`B1686 precompiled ${run.programs} programs for ${names.length} states (${names.join(', ')}) in ${run.compileMs} ms, at most ${run.longestMs} ms at once, built after ${run.readyMs} ms`)
    return true
  }
  const poll=()=>{if(!ready())setTimeout(poll,100)}
  setTimeout(poll,1000)
  return ready
}
// B1982: the programs of an asked variant, a few at a time like the others, then those of what came into the city meanwhile.
// Returns ready(). A third of all the programs were for the light of the other tier (skylight.js), about a megabyte each
// in the browser's graphics process, and a machine that keeps its pace never switches.
export function prepare(name){
  const v=variants.filter(v=>v.name===name),first=ahead(v)
  let rest=null
  return ()=>first()&&(rest??=v.length?compileAs(v[0].apply):()=>true)()
}
// Has the programs made of the scene's meshes not in seen yet, one of each kind, until about most new ones have come.
// Returns whether some are left. any: the unlit ones too (the fades' copies are materials of their own).
function some(seen,most,any){
  const todo=[]
  scene.traverse(o=>{
    if(!o.material||!(o.isMesh||o.isPoints||o.isLine||o.isSprite))return
    if(!any&&!relit(o.material))return
    const g=o.geometry,kind=kindOf(o)+(g?Object.keys(g.attributes).join():'')
    for(const m of Array.isArray(o.material)?o.material:[o.material]){const key=m.uuid+kind;if(!seen.has(key)){todo.push([o,key]);break}}
  })
  const n=renderer.info.programs.length
  const full=()=>renderer.info.programs.length-n>=most
  let i=0
  // B1982: in one call. Each looks for the lights through the whole scene, and one call for every 16 things took up to
  // 0.15 s in a ride here.
  if(todo.length)renderer.compile({traverse:fn=>{for(;i<todo.length&&!full();i++){fn(todo[i][0]);seen.add(todo[i][1])}},traverseVisible(){}},camera,scene)
  return i<todo.length
}
testApi({precompile:{stats,ahead,get variants(){return variants.map(v=>v.name)}}})
