// B1674: patient.js for WebGPU: no frame waits for a render pipeline. three.js makes a new thing's pipeline in the middle of
// the frame that draws it first, and everything drawn after it waits for the driver: a drive stood still for up to 3 s.
// Here such a pipeline is made beside the game (createRenderPipelineAsync) and the thing is left out of the picture, or its
// shadow out of the map, until it is there. The same things as under WebGL do wait: what was in the picture before (it
// would vanish) and the effects' full-screen passes (a scene of their own). A road and the ground are drawn with their
// stand-in meanwhile (stand-in.js).
// A thing of the picture that changes its material (a cross-fade's copy, fade-art.js; it was made in the frame, two at once
// took 0.65 s) is drawn with the one it had until the new one's pipeline is there; a moving thing's shadow is left out.
// Behind the loading screen nothing waits, the passes neither: nobody sees what is left out. firstPicture() below draws
// there until nothing is, and only then the screen lifts: the 49 pipelines of the first picture used to be asked for in
// its last frame, and the game then stood still for 6 s.
import {patience} from './patient-rules.js'
import {standIn,hasStandIn} from './stand-in.js'

export const made={count:0,waiting:0} // pipelines asked for since the page began, and those of them not there yet

// Asks for the pipelines of what f draws, without waiting; the promise is kept once they are all there.
let batch=null
export function ask(f){
  const on=patience.on,outer=batch,mine=batch=[]
  patience.on=false
  try{f()}finally{patience.on=on;batch=outer}
  return Promise.all(mine)
}
// One asked for elsewhere (own/frame.js) belongs to what is being asked for now too.
export const noted=promise=>{batch?.push(promise)}
// What a frame may spend, in ms, on things drawn for the first time: the text of a program is put together in the page (10 ms
// each for a house's windows), and a square of the city that came whole held one frame for 0.24 s. The rest wait for the next one.
// B1982: 3, not 8: of a drive's longest pictures this was the largest part of the drawing. By the clock, with what goes before three.js's
// own part of it (webgpu-patch.js), and what a new tile has made ready ahead of time (webgpu-ahead.js) in what is left of it.
export const FIRST=3
// B1982: and less where the picture is full without them: they came in more than half of a drive's longest pictures. before: ms this picture
// has taken when its drawing begins; drawing: what the drawing usually takes without them; usual: both, of late; behind: pictures in
// a row that left something out. A machine that is over the goal in every picture has them in its lighter ones. TIGHT: the least: one thing comes whatever it takes.
export const TIGHT=1,FULL=13.5
export function firstRoom(before,drawing,usual,behind=0){
  const goal=Math.max(FULL,usual+1.5)
  return Math.min(FIRST,Math.max(TIGHT,goal-before-drawing)+behind*.1)
}
// B1982: a thing never drawn before that is so small in the picture (its ball, in pixels), or a mover's part so small that is to cast into
// the near map, comes in a picture that has no other new thing: a dog 300 m off came in six parts at once, each a pixel wide and each
// 0.15 ms on an Xbox. None waits longer than LONGEST pictures.
export const SMALL=8,SMALL_CAST=16,LONGEST=40
// B1982: how many bytes of one shape's corners a picture sends while it is only made ready: a tile's roads are 5 to 9 MB in seven buffers,
// which all went to the card in one picture. A larger shape goes a buffer or two at a time, in the pictures before its tile is shown.
export const PART=1e6
// The next part of it. True: there is more to come. renderer: three.js's; o: its render object, whose program's text is there.
export function sendPart(renderer,o,part=PART){
  const shapes=renderer._geometries,sent=renderer._attributes;if(!shapes||!sent||!o.getAttributes)return false
  const seen=new Set(),todo=[];let all=0
  const add=(a,type)=>{
    const data=a.isInterleavedBufferAttribute?a.data:a;if(sent.has(a)||seen.has(data))return
    seen.add(data);const size=data.array?.byteLength??0;all+=size;todo.push([a,type,size])
  }
  for(const a of o.getAttributes())if(!a.isStorageBufferAttribute&&!a.isStorageInstancedBufferAttribute)add(a,1)
  const index=shapes.getIndex(o);if(index)add(index,2)
  if(all<=part)return false
  // three.js lets go of the buffers of the shapes it knows: also of one whose tile is given up halfway.
  if(!shapes.has(o))shapes.initGeometry(o)
  let bytes=0
  for(const [a,type,size] of todo){
    if(bytes&&bytes+size>part)return true
    sent.update(a,type);bytes+=size
  }
  return false
}
// How many pixels a thing's ball spans in the picture of eye, `height` pixels high.
export function pixels(object,geometry,eye,height){
  const e=object.matrixWorld.elements,c=eye.matrixWorld.elements,s=geometry?.boundingSphere,q=s?.center,r=s&&s.radius>=0?s.radius:1
  const x=(q?e[0]*q.x+e[4]*q.y+e[8]*q.z:0)+e[12]-c[12],y=(q?e[1]*q.x+e[5]*q.y+e[9]*q.z:0)+e[13]-c[13],z=(q?e[2]*q.x+e[6]*q.y+e[10]*q.z:0)+e[14]-c[14]
  const wide=Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10])
  return r*Math.sqrt(wide/Math.max(x*x+y*y+z*z,1e-6))*eye.projectionMatrix.elements[5]*height
}
export function gpuPatient(renderer,scene,shadows,stats){
  if(renderer.isOwnRenderer){renderer.city(scene,shadows,stats,{standIn,hasStandIn});return} // B2299: it waits by itself
  const {backend}=renderer,make=backend.createRenderPipeline,draw=backend.draw,known=new WeakMap()
  // of: what each thing has been drawn into (1 the picture, 2 a map of the sun), had: what it was last drawn with in the picture, while
  // that material lives. came: where three.js has met it
  // (its program may still be on its way), 4: with the paint of its fade (fade-art.js).
  const about=object=>{let w=known.get(object);if(!w)known.set(object,w={of:0,came:0,had:null,at:-1});return w}
  const shown=object=>known.get(object)?.of??0
  const pass=o=>o.camera.isOrthographicCamera?2:1,was=o=>(shown(o.object)&pass(o))>0
  const living=new WeakSet(),gone=e=>{deaths++;living.delete(e.target)}
  let deaths=0 // how many have gone: what was looked for since the last of them (at) is still there
  const keep=(w,m)=>{w.had=m;w.at=deaths;if(!living.has(m)&&m.addEventListener){living.add(m);m.addEventListener('dispose',gone)}}
  const last=o=>{if(o.group||pass(o)===2)return null;const m=known.get(o.object)?.had;return m&&m!==o.material&&living.has(m)?m:null}
  const moves=o=>pass(o)===2&&!!(o.object.isSkinnedMesh||o.object.isInstancedMesh)
  const direct=renderer._renderObjectDirect
  let at=-1,spent=0,most=FIRST,left=false,behind=0,news=0,readied=0,due=false,drew=false,parted=false
  const today=()=>{const {frame}=renderer.info;if(frame!==at){at=frame;behind=left?behind+1:0;left=false;spent=news=readied=0}}
  // Whether it can wait for a picture without another new thing. Not a shadow of the kept part, which would have to be drawn anew.
  const waits=(object,geometry,map)=>{
    const {eye}=renderer.firsts;if(!news||!eye||!object.matrixWorld||pixels(object,geometry,eye,renderer.domElement.height)>=(map?SMALL_CAST:SMALL))return false
    const w=about(object),{frame}=renderer.info;if(!(frame-w.asked<=2))w.since=frame
    w.asked=frame
    if(frame-w.since>LONGEST||w.came&(map?2:1))return false
    stats.small=(stats.small||0)+1;return true
  }
  renderer.firsts={
    eye:null, // the camera of the picture (webgpu-bundles.js)
    get news(){today();return news}, // how many things have come for the first time in this picture
    get made(){today();return readied}, // and how many were made ready beforehand
    left:share=>{today();return most*share-spent},
    get spent(){return spent}, // of the last picture, until the next one is drawn
    room(before,drawing,usual){most=firstRoom(before,drawing,usual,behind)},
    spend(ms){today();spent+=ms},
    knows:(object,into)=>((known.get(object)?.came??0)&into)>0,
    // Whether a thing is not even looked at in this picture: never drawn, and the time is up. (A road and the ground have stand-ins.)
    skips(object,from,camera,material,geometry=object.geometry){
      if(standing||renderer.quiet||!patience.on)return false
      if(camera.isOrthographicCamera){
        // What moves, drawn over the kept part of the near map: that is drawn in every picture, so its shadow only comes a picture later.
        if(from.isShadowStage!==true||renderer.autoClear!==false||(shown(object)&2)>0)return false
        today();if(spent<most)return waits(object,geometry,true)
        left=true;stats.later=(stats.later||0)+1;return true
      }
      if(from!==scene||(shown(object)&1)>0||hasStandIn(material))return false
      today();if(spent<most)return waits(object,geometry,false)
      left=true;stats.later=(stats.later||0)+1;return true
    },
    // Whether what was made ready last goes on in the next picture (sendPart), with nothing to wait for.
    get parted(){return parted},
    // Draws without a command to the card. All of it counts, once. True: it could have been drawn, its program is there.
    quietly(f){
      today();const had=spent,t=performance.now();renderer.quiet=true;drew=parted=false;readied++
      try{f()}finally{renderer.quiet=false;spent=had+performance.now()-t}
      return drew
    },
  }
  // Whether three.js has the text of this thing's program already.
  const renderOf=(object,m,scene,camera,lights,clipping,id)=>renderer._objects.get(object,m,scene,camera,lights,renderer._currentRenderContext,clipping,id)
  const written=(...of)=>{
    const nodes=renderer._nodes,o=renderOf(...of)
    return nodes.get(o).nodeBuilderState!==undefined||nodes.nodeBuilderCache.has(nodes.getForRenderCacheKey(o))
  }
  // Left for a later picture: a shadow out of its map, a thing with the material it had or, a road and the ground, with the stand-in.
  function wait(o,before){
    if(renderer.quiet)return
    if(spent>=most)left=true
    stats.later=(stats.later||0)+1
    if(pass(o)===2){if(!due){due=true;setTimeout(()=>{due=false;shadows()})}return}
    if(before)return again(o,before)
    const plain=hasStandIn(o.material)?standIn(o.material,renderer.info.frame):null
    if(plain)again(o,plain)
  }
  renderer._renderObjectDirect=function(object,m,from,camera,lights,group,clipping,id){
    if(standing||!patience.on||!city({scene:from}))return direct.call(this,object,m,from,camera,lights,group,clipping,id)
    const o={object,material:m,scene:from,camera,lightsNode:lights,group,clippingContext:clipping,passId:id},seen=was(o),before=seen?last(o):null
    const come=()=>{const w=about(object),into=pass(o)===2?2:m.fades?4:1;if(!(w.came&into)){today();w.came|=into;if(!renderer.quiet)news++}}
    if(m.fades)come()
    if(seen&&!before&&!moves(o)&&!renderer.quiet)return direct.call(this,object,m,from,camera,lights,group,clipping,id)
    today()
    // (A shadow whose text is there costs little, and leaving it out has the kept maps drawn anew.)
    if(spent>=most&&(!seen&&pass(o)===1||!written(object,m,from,camera,lights,clipping,id)))return wait(o,before)
    // B1982: the text of a picture's program is made in parts over several pictures, not in the one that wants it: that took 10 to 40 ms.
    // A shadow's is short, and each picture it waits has its map drawn anew.
    if(renderer._nodes.advance&&pass(o)===1&&!written(object,m,from,camera,lights,clipping,id)){
      const t=performance.now(),there=renderer._nodes.advance(renderOf(object,m,from,camera,lights,clipping,id),t+Math.max(TIGHT,most-spent))
      spent+=performance.now()-t
      if(!there||spent>=most)return wait(o,before)
    }
    const t=performance.now()
    if(renderer.quiet&&!seen&&pass(o)===1&&written(object,m,from,camera,lights,clipping,id)&&sendPart(renderer,renderOf(object,m,from,camera,lights,clipping,id))){parted=true;return}
    if(!seen)come()
    try{return direct.call(this,object,m,from,camera,lights,group,clipping,id)}finally{spent+=performance.now()-t}
  }
  if(renderer._handleObjectFunction===direct)renderer._handleObjectFunction=renderer._renderObjectDirect // (three.js has it by this name too)
  const warm=new Set()
  let standing=false
  // The city's picture and the sun's maps of it, which have a stage of their own (webgpu-shadows.js).
  const city=o=>o.scene===scene||o.scene.isShadowStage===true
  backend.createRenderPipeline=function(o,promises){
    stats.programs++
    made.count++
    if(promises||patience.on&&(!city(o)||standing||was(o)&&!last(o)&&!moves(o)&&!renderer.quiet))return make.call(this,o,promises)
    const promised=[],shade=pass(o)===2,q=this.get(o.pipeline)
    make.call(this,o,promised)
    stats.waiting=++made.waiting
    // One that failed stays without a pipeline and is never drawn, as three.js does with an error of its own.
    const there=Promise.all(promised).then(()=>{stats.waiting=--made.waiting;if(!q.pipeline)q.error=true;else if(shade)shadows()})
    batch?.push(there)
  }
  backend.draw=function(o,info){
    const q=this.get(o.pipeline)
    if(q.pipeline||q.error){
      if(!standing&&city(o)){
        const into=pass(o),w=o.about??=about(o.object)
        w.of|=into;drew=true
        if(into===1&&(w.had!==o.material||w.at!==deaths)&&!o.group&&!renderer.quiet)keep(w,o.material)
        // The stand-in's own pipeline, under the thing itself, behind the loading screen.
        if(!patience.on&&into===1&&hasStandIn(o.material)){
          const plain=standIn(o.material,renderer.info.frame),kind=plain&&plain.name+!!plain.map+Object.keys(o.geometry?.attributes??{})
          if(plain&&!warm.has(kind)){warm.add(kind);stand(o,plain)}
        }
      }
      return draw.call(this,o,info)
    }
    stats.held++
    if(renderer.quiet)return
    if(standing||!patience.on||pass(o)===2)return
    const before=city(o)?last(o):null
    if(before)return again(o,before)
    if(!hasStandIn(o.material))return
    // info.frame: under WebGPU info.render.frame stays 0, and by that the stand-in kept its first light, a day's
    // grass by night.
    const plain=standIn(o.material,renderer.info.frame)
    if(plain)stand(o,plain)
  }
  // B1982: whether the thing can be drawn with its earlier material: with that program's text there already, and corners that have all it
  // reads. A thing given another shape along with another material (see-through.js, a mesh joined anew) has neither: three.js then made
  // a program that nobody wants in the middle of the picture, or failed there.
  function wears(o,m){
    const get=renderer._objects?.get;if(!get)return true
    const {object}=o,q=get.call(renderer._objects,object,m,o.scene,o.camera,o.lightsNode,renderer._currentRenderContext,o.clippingContext,o.passId),nodes=renderer._nodes
    const state=nodes.get(q).nodeBuilderState??nodes.nodeBuilderCache.get?.(nodes.getForRenderCacheKey(q))
    return state?!state.nodeAttributes||state.nodeAttributes.every(n=>n.node?.attribute||object.geometry.getAttribute(n.name)!==undefined):nodes.nodeBuilderCache.has(nodes.getForRenderCacheKey(q))
  }
  function again(o,m){if(wears(o,m))stand(o,m);else stats.unfit=(stats.unfit||0)+1}
  function stand(o,m){
    standing=true
    try{renderer._renderObjectDirect(o.object,m,o.scene,o.camera,o.lightsNode,o.group,o.clippingContext,o.passId);stats.stood++}finally{standing=false}
  }
}
// The first picture, drawn again and again behind the loading screen until it asks for hardly a new pipeline and has them.
// add(): the city has got something new. draws(): whether this frame should draw (only once those asked for are there).
// few: the world moves on, and somebody new walks in at every look; those come into the picture during play.
export function firstPicture(m=made,few=3){
  let wanted=true,before=-few-1
  return {
    add(){wanted=true},
    draws(){
      if(m.waiting>few)return false
      const due=wanted||m.count-before>few
      wanted=false;before=m.count
      return due
    },
    ready:()=>!wanted&&m.waiting<=few&&m.count-before<=few,
  }
}
