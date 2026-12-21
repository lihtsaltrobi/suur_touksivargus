// B1673: which renderer draws the game, WebGPU (three.js WebGPURenderer) or WebGL (WebGLRenderer). Pure, for renderer.js,
// the modules that guard what WebGPU cannot do yet, and the tests. docs/webgpu-migration.md has the plan.
//   auto    the default: WebGPU where the browser has it (navigator.gpu, an adapter, init() succeeds), else WebGL;
//           but only once WEBGPU_DEFAULT_READY is true. Until then auto is plain WebGL, and the WebGPU module is not
//           even downloaded.
//   webgpu  WebGPU whenever the browser has it (for development and checking), else WebGL.
//   webgl   always WebGL.
// ?renderer=webgpu|webgl|auto in the address wins over the choice kept in this browser (localStorage 'renderer').

// Rows 2–4 of the WebGPU work (onBeforeCompile and ShaderMaterials in TSL, post-processing and the direct GL) make the
// picture right under WebGPU; row 5 sets this to true, and from then auto picks WebGPU where the browser has it.
export const WEBGPU_DEFAULT_READY=false
export const modes=['auto','webgpu','webgl']
export const fallback='auto'
export const storeKey='renderer'
export const known=v=>modes.includes(v)?v:null

// The mode asked for: the address first, then the kept choice, else auto.
export function chosen(search,stored){
  let asked=null
  try{asked=new URLSearchParams(search||'').get('renderer')}catch{}
  return known(asked)||known(stored)||fallback
}
// Whether this mode tries WebGPU at all (and so loads the WebGPU module).
export const wantsWebGPU=(mode,ready=WEBGPU_DEFAULT_READY)=>mode==='webgpu'||(mode==='auto'&&!!ready)

// The renderer used, from what the browser had: gpu (navigator.gpu is there), adapter (requestAdapter() gave one),
// loaded (the WebGPU module came), init (WebGPURenderer.init() resolved) and backend (it runs on its WebGPU backend,
// not three.js's own WebGL2 fallback). Each fact is checked only if the previous ones held; one missing is enough.
// Returns {use:'webgpu'|'webgl', why} — why: null when it went as asked, else the reason for falling back.
export function decide({mode=fallback,ready=WEBGPU_DEFAULT_READY,gpu=false,adapter=false,loaded=false,init=false,backend=false}={}){
  if(!wantsWebGPU(known(mode)||fallback,ready))return {use:'webgl',why:null}
  const missing=!gpu?'no navigator.gpu':!adapter?'no WebGPU adapter':!loaded?'the WebGPU module did not load':!init?'WebGPURenderer init() failed':!backend?'WebGPURenderer fell back to its WebGL2 backend':null
  return missing?{use:'webgl',why:missing}:{use:'webgpu',why:null}
}

// The renderer is a WebGPURenderer (the game never keeps one on its WebGL2 backend: decide() above).
export const isWebGPU=renderer=>!!renderer?.isWebGPURenderer
// B1686: whether three.js checks each new shader program (renderer.debug.checkShaderErrors). The check asks the driver
// for the program's and both shaders' logs on its first use, and each ask waits until the driver has built it, which
// undoes the background compile (KHR_parallel_shader_compile). So off for players; on in tests (?test) and on a DEBUG
// server (debug: its welcome said so, debug-gate.js), where a broken shader should say why. localStorage
// 'shaderChecks' 'on' or 'off' wins, for measuring.
export const shaderChecks=(search,stored,debug=false)=>stored==='on'||stored!=='off'&&(search==='?test'||!!debug)

// B1707: the WebGL canvas's own context. The 3D picture reaches it multisampled from elsewhere (bloom.js's picture with
// the effects on, plain.js's 4× framebuffer without them), so the canvas needs neither multisampling nor depth, and
// its 4× colour and depth (about 66 MB at 1920×1080) and their resolve each frame are saved. localStorage 'canvasAA'
// 'on' gives the canvas its multisampling and depth back, for comparing: then plain.js draws straight to it as before.
export const canvasAAKey='canvasAA'
export const canvasOptions=stored=>{const aa=stored==='on';return {antialias:aa,depth:aa,stencil:false}}

// WebGPURenderer has no ShaderChunk, so the roll-off that replaces three.js's CustomToneMapping place-holder (B1573,
// light-rules.js) does not reach it. Khronos PBR Neutral is the nearest built-in: it too keeps the colours below about
// 0.76 as they are and compresses only the bright end. The other curves are built in on both.
export const webgpuTone={CustomToneMapping:'NeutralToneMapping'}
export const toneFor=(name,webgpu)=>webgpu&&webgpuTone[name]||name

// A WebGPU vertex buffer's stride must be a multiple of 4 bytes, so 1 or 3 bytes (Int8/Uint8 × 1 or 3) or 2 or 6 bytes
// (Int16/Uint16 × 1 or 3) cannot be drawn as they are. Such an array is given back as floats (normalized ones as the
// GPU would read them: unsigned /max, signed /max clamped at -1); an array that fits comes back as it is.
const maxOf={Int8Array:127,Uint8Array:255,Uint8ClampedArray:255,Int16Array:32767,Uint16Array:65535}
export function fitVertex(array,itemSize,normalized=false){
  if((array.BYTES_PER_ELEMENT*itemSize)%4===0)return {array,normalized}
  const max=normalized&&maxOf[array.constructor.name]
  return {array:max?Float32Array.from(array,v=>Math.max(-1,v/max)):Float32Array.from(array),normalized:false}
}
