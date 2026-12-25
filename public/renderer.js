// B1673: the WebGPU side of the renderer choice (renderer-rules.js). main.js asks here first; when WebGPU is not wanted
// (WebGL chosen, or auto before WEBGPU_DEFAULT_READY) nothing is loaded and main.js makes its WebGLRenderer as before.
// When it is wanted but the browser cannot give it, main.js falls back to the WebGLRenderer too and the console says why
// once. A canvas that WebGPU already took a context from cannot give WebGL one, so then a fresh canvas takes its place.
import {chosen,decide,wantsWebGPU,storeKey} from './renderer-rules.js'

export const choice={mode:'webgl',use:'webgl',why:null,adapter:null}

function kept(){try{return localStorage.getItem(storeKey)}catch{return null}}
function fresh(canvas){
  const c=canvas.cloneNode(false)
  canvas.replaceWith(c)
  return c
}

// Returns {canvas, renderer}: renderer is a ready WebGPURenderer, or null for main.js to make the WebGLRenderer on canvas.
export async function webgpu(canvas,options){
  const mode=choice.mode=chosen(globalThis.location?.search,kept())
  const facts={mode}
  const done=(renderer=null)=>{
    const d=decide(facts)
    Object.assign(choice,d)
    if(d.why)console.warn('[renderer] WebGPU asked for ('+mode+') but not used: '+d.why+'. Drawing with WebGL.')
    return {canvas,renderer:d.use==='webgpu'?renderer:null}
  }
  if(!wantsWebGPU(mode))return done()
  facts.gpu=!!globalThis.navigator?.gpu
  if(!facts.gpu)return done()
  const adapter=await navigator.gpu.requestAdapter({powerPreference:options?.powerPreference}).catch(()=>null)
  facts.adapter=!!adapter
  if(!adapter)return done()
  choice.adapter=adapter.info?{vendor:adapter.info.vendor,architecture:adapter.info.architecture,description:adapter.info.description}:{}
  let W=null
  try{W=await import('./vendor/three.webgpu.min.js');facts.loaded=true}catch(e){console.warn('[renderer]',e);return done()}
  let renderer=null
  try{
    // alpha: as the WebGL canvas, which has none: the page never shines through (B1676: names mark themselves in it, prims-art.js).
    renderer=new W.WebGPURenderer({canvas,alpha:false,...options})
    await renderer.init()
    facts.init=true
    facts.backend=!!renderer.backend?.isWebGPUBackend
  }catch(e){console.warn('[renderer] WebGPURenderer init():',e)}
  const out=done(renderer)
  // B1674: the game's material patches (GLSL) reach the node materials through this. Never under WebGL.
  if(out.renderer){
    (await import('./webgpu-patch.js')).install(W,renderer)
    renderer.oneSubmit=(await import('./webgpu-queue.js')).oneSubmit(renderer.backend.device) // B2002
  }
  if(!out.renderer&&renderer){
    try{renderer.dispose()}catch{}
    out.canvas=fresh(canvas)
  }
  return out
}
