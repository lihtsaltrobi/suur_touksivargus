// B1673: which renderer draws the game, WebGPU (three.js WebGPURenderer) or WebGL (WebGLRenderer). Pure, for renderer.js,
// the modules that guard what WebGPU cannot do yet, and the tests. docs/webgpu-migration.md has the plan.
//   auto    the default: WebGPU where it has been tried (startsWebGPU() below: a computer with Chrome, Edge or another
//           Chromium) and the browser has it (navigator.gpu, an adapter, init() succeeds), else WebGL, and then the WebGPU
//           module is not even downloaded.
//   webgpu  WebGPU whenever the browser has it (for development and checking), else WebGL.
//   webgl   always WebGL.
// ?renderer=webgpu|webgl|auto in the address wins over the choice kept in this browser (localStorage 'renderer'), which
// the Controls panel sets (renderer-row.js, B2007).
import {strong} from './quality-rules.js'

// B1677: auto picks WebGPU. False brings WebGL back to everybody who has not chosen.
export const WEBGPU_DEFAULT_READY=true
// 'own': the game's own renderer in three.js's place (own/start.js, docs/own-renderer.md), for trying it out: on WebGPU, or on WebGL2 where the browser
// has none (docs/own-gl.md). 'own-gl': on WebGL2 even where there is WebGPU.
export const modes=['auto','webgpu','webgl','own','own-gl']
export const isOwn=mode=>mode==='own'||mode==='own-gl'
export const fallback='auto'
export const storeKey='renderer'
export const known=v=>modes.includes(v)?v:null

// B2007: the rule of each platform, here only: platform -> renderer. 'webgl': WebGPU never starts there by itself and there is
// no setting (an Xbox's graphics process crashes with it). 'webgpu': its default, where the player has not chosen
// and it has not failed. No entry: auto.
const platforms={xbox:'webgl'}
export const platformOf=(search,agent)=>strong(search,agent)?'xbox':null
// B1677: where auto starts WebGPU. Phones and tablets have many kinds of drivers and the speed there is not measured; Firefox's and
// Safari's WebGPU has not been tried. They have it in the settings.
export const startsWebGPU=agent=>WEBGPU_DEFAULT_READY&&/Chrome\/\d/.test(agent||'')&&!/Android|Mobile|iPhone|iPad/.test(agent)
export const rendererFor=platform=>platforms[platform]??null
// The mode asked for: the address first, then the platform's 'webgl', the kept choice, the platform's 'webgpu', else auto.
// back: this tab lost the graphics card under WebGPU, so its reloads stay on WebGL whatever the address says.
export function chosen(search,stored,{rule=null,back=false}={}){
  if(back)return 'webgl'
  let asked=null
  try{asked=known(new URLSearchParams(search||'').get('renderer'))}catch{}
  if(asked&&asked!==fallback)return asked
  if(rule==='webgl')return rule
  const own=asked?null:known(stored)
  return own&&own!==fallback?own:rule||fallback
}
// B2007: what is kept of a start with WebGPU while it lasts (localStorage, renderer-guard.js): left: how many starts in
// a row the player left before the picture came; away: left just now (or the tab is hidden). A mark still there at
// the next start and not away is a browser that crashed or hung. Leaving early once is only impatience, twice is not.
export const startKey='rendererStart'
export const readStart=text=>{try{const m=JSON.parse(text);return m&&typeof m==='object'?{left:Number.isInteger(m.left)&&m.left>0?m.left:0,away:m.away===true,...m.own===true?{own:true}:{}}:null}catch{return null}}
export const unfinished=m=>!!m&&(!m.away||m.left>=2)
// This tab went back to WebGL after losing the card (sessionStorage): 'new' until the player has been told.
export const backKey='rendererBack'
// B1674: a phone's driver may turn down every program without a word; then nothing is drawn and the player stands in the dark
// (rob's phone, 25 December). Whether a small copy of the picture (rgba bytes) is all black: the darkest night has its sky.
export const blackPicture=bytes=>{for(let i=0;i<bytes.length;i++)if(i%4!==3&&bytes[i]>2)return false;return bytes.length>0}
// What the card said, kept in this browser (faultKey) and shown under the setting, for whoever can mend it.
export const faultKey='renderer-fault'
export function faultLine(f){
  if(!f||typeof f!=='object')return ''
  const card=[f.vendor,f.architecture].filter(Boolean).join(' '),said=(f.said||[]).map(s=>String(s).replace(/\s+/g,' ').slice(0,220))
  return `WebGPU viimati siin: ${f.why||'katkes'}. ${card?`Kaart: ${card}. `:''}Programme ${f.asked||0}, ebaõnnestus ${f.failed||0}, ootel ${f.waiting||0}.${said.length?' '+said.join(' | '):''}`
}
export const notices={
  black:'WebGPU jättis pildi mustaks. Mäng joonistab nüüd jälle WebGL-iga.',
  lost:'WebGPU katkes. Mäng joonistab nüüd jälle WebGL-iga.',
  start:'WebGPU ei läinud käima. Mäng joonistab WebGL-iga.',
  none:'WebGPU ei ole selles brauseris saadaval, mäng joonistab WebGL-iga.'
}
// B1674: 'webgl' that the game itself kept after a failure (localStorage offKey: {at, n}: when, and how many times by now) is not
// for ever: one crash of the browser's graphics process is no reason to stay off WebGPU. It is tried again after a day,
// after another failure three days later, then ten, then every thirty. The player's own choice takes the mark away and stays.
export const offKey='rendererOff'
const day=864e5,rests=[1,3,10,30]
export const readOff=text=>{try{const m=JSON.parse(text);return m&&Number.isFinite(m.at)&&Number.isInteger(m.n)&&m.n>0?{at:m.at,n:m.n}:null}catch{return null}}
export const restOf=n=>rests[Math.min(n,rests.length)-1]*day
// The mark after one more failure: failures over sixty days apart have nothing to do with each other.
export const offAgain=(off,now)=>({at:now,n:off&&now-off.at<60*day?off.n+1:1})
// Whether the time has come (a clock set back counts as come).
export const tryAgain=(stored,off,now)=>stored==='webgl'&&!!off&&(now<off.at||now-off.at>=restOf(off.n))
// B2299: the game's own renderer first wherever WebGPU would start (by itself, or by the player's choice of WebGPU). An address that names
// a renderer gets that very one. What goes wrong with ours (it does not start, the card is lost, the picture is black) is no reason to leave
// WebGPU: three.js's takes over, and ours is tried again after the same rests (localStorage ownOffKey: {at, n}).
export const OWN_DEFAULT_READY=false
export const ownOffKey='ownRendererOff'
const named=search=>{try{return known(new URLSearchParams(search||'').get('renderer'))??fallback}catch{return fallback}}
export const ownFirst=({mode,search='',ready=false,off=null,now=0,on=OWN_DEFAULT_READY})=>
  on&&(mode==='auto'&&ready||mode==='webgpu'&&named(search)===fallback)&&(!off||now<off.at||now-off.at>=restOf(off.n))
// How a page starts. start: the mark above. Returns {mode, keep, notice}: keep, when not null, is the choice to keep.
export function opening({search='',stored=null,start=null,back=null,rule=null,off=null,now=0}={}){
  if(tryAgain(stored,off,now))stored=null
  const failed=unfinished(start),mode=chosen(search,failed?'webgl':stored,{rule,back:!!back})
  return {mode,keep:failed?'webgl':null,notice:back==='new'?'lost':back==='black'?'black':failed&&mode==='webgl'?'start':null}
}
// After a start that decide() below turned down (why): the choice to keep and the notice. A module that did not come is the
// network's fault, so the choice stays.
export function turnedDown(why,mode,stored){
  if(!why)return {keep:null,notice:null}
  const missing=/^no /.test(why),net=/did not load/.test(why)
  return {keep:net?null:missing?stored==='webgpu'?'auto':null:'webgl',notice:mode!=='webgpu'?null:missing?'none':'start'}
}
// The address's query with renderer=mode, or without any (null); the rest stays to the letter.
export function withRenderer(search,mode=null){
  const parts=String(search||'').replace(/^\?/,'').split('&').filter(p=>p&&!/^renderer(=|$)/.test(p))
  if(mode)parts.push('renderer='+mode)
  return parts.length?'?'+parts.join('&'):''
}
// Whether this mode tries WebGPU at all (and so loads the WebGPU module).
export const wantsWebGPU=(mode,ready=WEBGPU_DEFAULT_READY)=>mode==='webgpu'||isOwn(mode)||(mode==='auto'&&!!ready)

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
// Whether its programs can be made before anything is drawn with them (precompile.js early): three.js's WebGPU renderer only does it by drawing.
export const makesAhead=r=>!isWebGPU(r)||r.isOwnRenderer===true
export const isWebGPU=renderer=>!!renderer?.isWebGPURenderer
// B1676: whether pictures of floating-point numbers can be drawn into: always under WebGPU (half floats, blended and read
// smoothly), under WebGL 2 with this extension. The passes after the picture (ao.js, taa.js, bloom.js…) ask it.
export const drawsFloats=renderer=>isWebGPU(renderer)||!!renderer?.extensions?.has('EXT_color_buffer_float')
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

// A WebGPU vertex buffer's stride must be a multiple of 4 bytes, so 1 or 3 bytes (Int8/Uint8 × 1 or 3) or 2 or 6 bytes
// (Int16/Uint16 × 1 or 3) cannot be drawn as they are. Such an array is given back as floats (normalized ones as the
// GPU would read them: unsigned /max, signed /max clamped at -1); an array that fits comes back as it is.
const maxOf={Int8Array:127,Uint8Array:255,Uint8ClampedArray:255,Int16Array:32767,Uint16Array:65535}
export function fitVertex(array,itemSize,normalized=false){
  if((array.BYTES_PER_ELEMENT*itemSize)%4===0)return {array,normalized}
  const max=normalized&&maxOf[array.constructor.name]
  return {array:max?Float32Array.from(array,v=>Math.max(-1,v/max)):Float32Array.from(array),normalized:false}
}
