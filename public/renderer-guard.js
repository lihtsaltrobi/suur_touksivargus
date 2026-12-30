// B2007: the safe way back from WebGPU to WebGL. Loaded by renderer.js only when a page starts with WebGPU; the rules are in
// renderer-rules.js. Two things are watched. The start: a mark is kept in this browser while the card is asked for, and
// again from the first frame until the city has been drawn; a page that finds the mark of a start that never ended draws
// with WebGL. The device: when it is lost (device.lost), the choice goes back to ordinary and the page is loaded again
// once, on WebGL, the way the update button does it (resume.js: the spot, health, weapons and the bus seat stay).
import {storeKey,startKey,backKey,withRenderer,blackPicture,faultKey,offKey,readOff,offAgain,ownOffKey} from './renderer-rules.js'
import {made} from './gpu-patient.js'
import {beside,inChromium} from './readback.js'
import {beforeReload} from './resume.js'
import {toast} from './hud.js'
import {G,w,renderer,onFrame,onDrawn} from './game.js'

// ms: how long the browser may take to give the card; how long a player waits before leaving means "it did not start";
// pictures: how many must be drawn after the loading screen.
export const patience=20000,impatient=30000,pictures=30
let left=0,since=0,leaving=false,over=false,about={},ours=false // ours: the game's own renderer (B2299)
const write=away=>{try{localStorage.setItem(startKey,JSON.stringify({left:left+(away?1:0),away,...ours?{own:true}:{}}))}catch{}}
const arm=()=>{since=performance.now();write(false)}
export function settled(){since=0;try{localStorage.removeItem(startKey)}catch{}}
export function begin(before,own=false){ours=own;left=before?.left||0;arm()}
// A promise the browser never answers counts as a refusal.
export const within=(promise,ms=patience)=>new Promise((yes,no)=>{
  const t=setTimeout(()=>no(Error('no answer in '+ms/1000+' s')),ms)
  promise.then(v=>{clearTimeout(t);yes(v)},e=>{clearTimeout(t);no(e)})
})
// Leaving or hiding the page in the middle of a start: early it is the player's own will, later the start was at fault.
const away=()=>{if(since&&performance.now()-since<impatient)write(true)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)away();else if(since)arm()})
addEventListener('pagehide',()=>{leaving=true;away()})
addEventListener('pageshow',e=>{if(e.persisted)leaving=false})

// What the card says of itself and against us, the first few words of it.
const heard={asked:0,failed:0,said:[]}
const note=t=>{if(t&&heard.said.length<3&&!heard.said.includes(t))heard.said.push(String(t).slice(0,400))}
function listen(device){
  device.addEventListener('uncapturederror',e=>note(e.error?.message))
  // three.js swallows the reason why a program could not be made.
  const make=device.createRenderPipelineAsync
  device.createRenderPipelineAsync=function(d){heard.asked++;return make.call(this,d).catch(e=>{heard.failed++;note((e.reason||'')+' '+(d.label||'')+' '+e.message);throw e})}
}
// B1674: the picture itself, looked at a few times once the player is in the city: black three times running is no picture.
const looks=8,every=2500
function watchPicture(){
  const c=document.createElement('canvas');c.width=c.height=16
  const g=c.getContext('2d',{willReadFrequently:true})
  let left=looks,black=0,at=0
  // B1982: a small picture of it read by a worker (readback.js) does not wait. What seems black there is looked at here again, so nobody is sent
  // to WebGL by a browser that makes no such pictures of a WebGPU canvas.
  let aside=inChromium()?beside(undefined,canvas=>createImageBitmap(canvas,{resizeWidth:16,resizeHeight:16})):null
  const fine=()=>{black=0;left=Math.min(left,1);if(!left)aside?.close()}
  onDrawn(999,()=>{
    const waits=aside&&(aside.busy||aside.broken)
    if(!left&&!waits||over||leaving||!G.begun||w.game||document.hidden)return
    const now=performance.now()
    if(waits){
      const bytes=aside.take()
      if(bytes&&!blackPicture(bytes)){fine();return}
      if(!bytes&&!aside.broken&&now-at<every)return
      aside.close();aside=null;left=looks;at=now // black, broken or no answer: from now on here
      return
    }
    if(!at)at=now
    if(now-at<every)return
    at=now;left--
    try{renderer.oneSubmit?.send();if(aside){aside.copy(renderer,[[0,0,16,16]]);return}g.drawImage(renderer.domElement,0,0,16,16)}catch{return}
    // Each look here waits for the card, some 40 ms: a picture seen twice is enough.
    if(!blackPicture(g.getImageData(0,0,16,16).data)){fine();return}
    if(++black>=3)lost({reason:'black',message:'the picture is black'},'black')
  })
}
export function watch(device,card={},own=false){
  ours=own
  settled();listen(device);watchPicture()
  about=card
  let seen=0
  onFrame(1,()=>{if(!seen){seen=1;arm()}})
  onDrawn(1,()=>{if(seen&&G.begun&&seen<=pictures&&++seen>pictures)device.queue.onSubmittedWorkDone().then(()=>{if(!over)settled()},()=>{})})
  // Any reason, 'destroyed' too: the game itself never destroys the device of a running page.
  device.lost.then(info=>{if(!leaving)lost(info)})
}
async function lost(info,back='new'){
  if(over)return
  over=true
  if(back!=='black')note(info?.message)
  try{localStorage.setItem(faultKey,JSON.stringify({why:back==='black'?'pilt jäi mustaks':'kaart katkes ('+(info?.reason||'?')+')',...about,...heard,waiting:made.waiting}))}catch{}
  console.warn('[renderer] the WebGPU device was lost ('+(info?.reason||'unknown')+'): '+(info?.message||'')+'. Loading again with '+(ours?'the renderer of three.js':'WebGL')+'.')
  settled()
  // Ours gives way to three.js's on WebGPU, not to WebGL; an address that names ours loses the name.
  if(ours){
    try{localStorage.setItem(ownOffKey,JSON.stringify(offAgain(readOff(localStorage.getItem(ownOffKey)),Date.now())))}catch{}
    if(/[?&]renderer=own/.test(location.search)||!ownOffKept())history.replaceState(history.state,'',location.pathname+withRenderer(location.search,'webgpu')+location.hash)
    return again()
  }
  try{localStorage.setItem(offKey,JSON.stringify(offAgain(readOff(localStorage.getItem(offKey)),Date.now())));localStorage.setItem(storeKey,'webgl')}catch{}
  // The next page must not start WebGPU, whatever its address says. Without sessionStorage the address itself says so.
  let kept=false
  try{sessionStorage.setItem(backKey,back);kept=sessionStorage.getItem(backKey)===back}catch{}
  if(!kept)history.replaceState(history.state,'',location.pathname+withRenderer(location.search,'webgl')+location.hash)
  return again()
}
const ownOffKept=()=>{try{return !!localStorage.getItem(ownOffKey)}catch{return false}}
async function again(){
  // The picture stands still from here on: say so, and do not walk on blindly.
  try{G.keys.clear();toast('WebGPU katkes. Laen mängu uuesti…')}catch{}
  await beforeReload()
  // Six slow map requests fill every connection to an HTTP/1.1 server, and the page itself waits behind them (seen: 30 s).
  window.stop()
  location.reload()
}
