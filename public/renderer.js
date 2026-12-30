// B1673: the WebGPU side of the renderer choice (renderer-rules.js). main.js asks here first; when WebGPU is not wanted
// (WebGL chosen, or auto where startsWebGPU() says no) nothing is loaded and main.js makes its WebGLRenderer as before.
// When it is wanted but the browser cannot give it, main.js falls back to the WebGLRenderer too and the console says why
// once. A canvas that WebGPU already took a context from cannot give WebGL one, so then a fresh canvas takes its place.
// B2307: on WebGPU the game draws with its own renderer (own/); three.js's WebGPURenderer is no longer here.
// B2007: renderer-guard.js (only with WebGPU) watches the start and the device, renderer-row.js (only once the Controls
// panel is opened) is the setting: a WebGL player downloads neither.
import {decide,wantsWebGPU,storeKey,startKey,backKey,readStart,opening,platformOf,rendererFor,startsWebGPU,turnedDown,notices,offKey,readOff,offAgain,tryAgain,isOwn} from './renderer-rules.js'

// To the server's log (fault-report.js), so that a card that will not draw our picture is heard of.
const tellServer=text=>import('./fault-report.js').then(m=>m.card(text)).catch(()=>{})
export const choice={mode:'webgl',use:'webgl',why:null,adapter:null,notice:null}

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

// Returns {canvas, renderer}: renderer is ours (own/start.js), ready, or null for main.js to make the WebGLRenderer on canvas.
export async function webgpu(canvas,options){
  const search=globalThis.location?.search,stored=read('localStorage',storeKey),start=readStart(read('localStorage',startKey))
  const rule=rendererFor(platformOf(search,globalThis.navigator?.userAgent))
  const off=readOff(read('localStorage',offKey)),now=Date.now()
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
    // (No WebGPU in this browser is no fault; a start that failed or never ended is.)
    if(facts.adapter&&d.why)tellServer(d.why)
    if(o.notice==='start')tellServer('the start before never ended')
    // (By default a browser without it is nothing to warn of.)
    if(d.why)console[mode==='auto'?'info':'warn']('[renderer] WebGPU asked for ('+mode+') but not used: '+d.why+'. Drawing with WebGL.')
    return {canvas,renderer:d.use==='webgpu'?renderer:null}
  }
  if(!wantsWebGPU(mode,ready))return done()
  // B2307: ours draws on WebGL2 where there is no WebGPU.
  facts.gpu=!!globalThis.navigator?.gpu||isOwn(mode)
  if(!facts.gpu)return done()
  try{guard=await import('./renderer-guard.js')}catch(e){facts.adapter=true;console.warn('[renderer]',e);return done()}
  guard.begin(o.keep?null:start)
  let adapter=mode==='own-gl'||!navigator.gpu?null:await guard.within(navigator.gpu.requestAdapter({powerPreference:options?.powerPreference})).catch(()=>null)
  if(!adapter&&isOwn(mode)){
    adapter=await import('./own/gl-start.js').then(m=>m.glCard(canvas)).catch(e=>{console.warn('[renderer] own on WebGL2:',e);return null})
    if(!adapter)canvas=fresh(canvas) // (it may have given its context)
  }
  facts.adapter=!!adapter
  if(!adapter)return done()
  choice.adapter=adapter.info?{vendor:adapter.info.vendor,architecture:adapter.info.architecture,description:adapter.info.description}:{}
  // B2299, B2307: our own renderer (docs/own-renderer.md). What goes wrong with it leads to three.js's WebGL.
  let renderer=null
  try{
    const own=await import('./own/start.js');facts.loaded=true
    renderer=await guard.within(own.start(canvas,adapter));facts.init=true
  }catch(e){console.warn('[renderer]',e)}
  const out=done(renderer)
  if(out.renderer)guard.watch(renderer.backend.device,choice.adapter)
  else if(canvas.getContext&&facts.loaded)out.canvas=fresh(canvas)
  return out
}
