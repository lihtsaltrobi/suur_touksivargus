// B1673: the WebGPU side of the renderer choice (renderer-rules.js). main.js asks here first; when WebGPU is not wanted
// (WebGL chosen, or auto where startsWebGPU() says no) nothing is loaded and main.js makes its WebGLRenderer as before.
// When it is wanted but the browser cannot give it, main.js falls back to the WebGLRenderer too and the console says why
// once. A canvas that WebGPU already took a context from cannot give WebGL one, so then a fresh canvas takes its place.
// B2007: renderer-guard.js (only with WebGPU) watches the start and the device, renderer-row.js (only once the Controls
// panel is opened) is the setting: a WebGL player downloads neither.
import {load,wanted} from './tuum.js'
import {decide,wantsWebGPU,storeKey,startKey,backKey,readStart,opening,platformOf,rendererFor,startsWebGPU,turnedDown,notices,offKey,readOff,offAgain,tryAgain,ownOffKey,ownFirst,unfinished,isOwn} from './renderer-rules.js'

export const choice={mode:'webgl',use:'webgl',why:null,adapter:null,notice:null,own:false}

const read=(store,key)=>{try{return globalThis[store].getItem(key)}catch{return null}}
const keep=(store,key,v)=>{try{if(v==null)globalThis[store].removeItem(key);else globalThis[store].setItem(key,v)}catch{}}
// Whether this tab went back to WebGL by itself. Only its reloads count; an address opened anew starts afresh.
function wentBack(){
  const back=read('sessionStorage',backKey)
  if(!back)return null
  const again=globalThis.performance?.getEntriesByType?.('navigation')[0]?.type==='reload'
  keep('sessionStorage',backKey,again?'told':null)
  return again?back:null
}
const row=()=>import('./renderer-row.js').catch(e=>console.warn('[renderer]',e))
function fresh(canvas){
  const c=canvas.cloneNode(false)
  canvas.replaceWith(c)
  return c
}

// Returns {canvas, renderer}: renderer is a ready WebGPURenderer, or null for main.js to make the WebGLRenderer on canvas.
export async function webgpu(canvas,options){
  const search=globalThis.location?.search,stored=read('localStorage',storeKey);let start=readStart(read('localStorage',startKey))
  const rule=rendererFor(platformOf(search,globalThis.navigator?.userAgent))
  const off=readOff(read('localStorage',offKey)),now=Date.now()
  const ownFailed=()=>keep('localStorage',ownOffKey,JSON.stringify(offAgain(readOff(read('localStorage',ownOffKey)),now)))
  if(start?.own&&unfinished(start)){ownFailed();start=null;keep('localStorage',startKey,null)} // (ours did not come up: three.js's is next, not WebGL)
  const o=opening({search,stored,start,back:wentBack(),rule,off,now}),mode=choice.mode=o.mode
  // The game's own 'webgl' and when it was kept (renderer-rules.js offKey). The mark stays through the new try: it counts.
  const giveUp=v=>{keep('localStorage',storeKey,v);if(v==='webgl')keep('localStorage',offKey,JSON.stringify(offAgain(off,now)))}
  if(o.keep){giveUp(o.keep);keep('localStorage',startKey,null)}
  else if(tryAgain(stored,off,now))keep('localStorage',storeKey,null)
  if(globalThis.navigator?.gpu&&rule!=='webgl')document.addEventListener('click',e=>{if(e.target.closest?.('#keys'))row().then(m=>m?.show())})
  const say=n=>{if(n){choice.notice=notices[n];row().then(m=>m?.say(choice.notice))}}
  say(o.notice)
  const ready=startsWebGPU(globalThis.navigator?.userAgent),facts={mode,ready}
  let guard=null
  const done=(renderer=null)=>{
    const d=decide(facts)
    Object.assign(choice,d)
    const t=turnedDown(d.why,mode,stored)
    if(t.keep)giveUp(t.keep)
    say(t.notice)
    if(d.why)guard?.settled()
    // (By default a browser without it is nothing to warn of.)
    if(d.why)console[mode==='auto'?'info':'warn']('[renderer] WebGPU asked for ('+mode+') but not used: '+d.why+'. Drawing with WebGL.')
    return {canvas,renderer:d.use==='webgpu'?renderer:null}
  }
  if(!wantsWebGPU(mode,ready))return done()
  // B2307: ours draws on WebGL2 where there is no WebGPU.
  facts.gpu=!!globalThis.navigator?.gpu||isOwn(mode)
  if(!facts.gpu)return done()
  try{guard=await import('./renderer-guard.js')}catch(e){facts.adapter=true;console.warn('[renderer]',e);return done()}
  const first=ownFirst({mode,search,ready,off:readOff(read('localStorage',ownOffKey)),now})
  guard.begin(o.keep?null:start,isOwn(mode)||first)
  let adapter=mode==='own-gl'||!navigator.gpu?null:await guard.within(navigator.gpu.requestAdapter({powerPreference:options?.powerPreference})).catch(()=>null)
  if(!adapter&&isOwn(mode)){
    adapter=await import('./own/gl-start.js').then(m=>m.glCard(canvas)).catch(e=>{console.warn('[renderer] own on WebGL2:',e);return null})
    if(!adapter)canvas=fresh(canvas) // (it may have given its context)
  }
  facts.adapter=!!adapter
  if(!adapter)return done()
  choice.adapter=adapter.info?{vendor:adapter.info.vendor,architecture:adapter.info.architecture,description:adapter.info.description}:{}
  // B2299: our own renderer; three.js's is not even downloaded.
  if(isOwn(mode)||first){
    let renderer=null
    try{
      const own=await import('./own/start.js');facts.loaded=true
      renderer=await guard.within(own.start(canvas,adapter));facts.init=facts.backend=true
    }catch(e){console.warn('[renderer] own:',e)}
    choice.own=!!renderer
    if(renderer||!first){
      const out=done(renderer)
      if(out.renderer)guard.watch(renderer.backend.device,choice.adapter,true)
      else if(canvas.getContext&&!facts.init)out.canvas=fresh(canvas)
      return out
    }
    // (A part that did not come over the network is no fault of ours.)
    if(facts.loaded)ownFailed()
    facts.loaded=facts.init=facts.backend=false
    if(canvas.getContext)canvas=fresh(canvas)
    guard.begin(null)
  }
  let W=null
  try{W=await import('./vendor/three.webgpu.min.js');facts.loaded=true}catch(e){console.warn('[renderer]',e);return done()}
  let renderer=null
  try{
    // alpha: as the WebGL canvas, which has none: the page never shines through (B1676: names mark themselves in it, prims-art.js).
    renderer=new W.WebGPURenderer({canvas,alpha:false,...options})
    await guard.within(renderer.init())
    facts.init=true
    facts.backend=!!renderer.backend?.isWebGPUBackend
  }catch(e){console.warn('[renderer] WebGPURenderer init():',e)}
  const out=done(renderer)
  // B1674: the game's material patches (GLSL) reach the node materials through this. Never under WebGL.
  if(out.renderer){
    if(wanted())renderer.tuum=await load() // B2297: the core draws, once it is there
    ;(await import('./webgpu-patch.js')).install(W,renderer)
    renderer.oneSubmit=(await import('./webgpu-queue.js')).oneSubmit(renderer.backend.device) // B2002
    guard.watch(renderer.backend.device,choice.adapter)
  }
  if(!out.renderer&&renderer){
    try{renderer.dispose()}catch{}
    out.canvas=fresh(canvas)
  }
  return out
}
