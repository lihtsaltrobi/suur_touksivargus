// B2007: the safe way back from WebGPU to WebGL. Loaded by renderer.js only when a page starts with WebGPU; the rules are in
// renderer-rules.js. Two things are watched. The start: a mark is kept in this browser while the card is asked for, and
// again from the first frame until the city has been drawn; a page that finds the mark of a start that never ended draws
// with WebGL. The device: when it is lost (device.lost), the choice goes back to ordinary and the page is loaded again
// once, on WebGL, the way the update button does it (resume.js: the spot, health, weapons and the bus seat stay).
import {storeKey,startKey,backKey,withRenderer} from './renderer-rules.js'
import {beforeReload} from './resume.js'
import {toast} from './hud.js'
import {G,onFrame,onDrawn} from './game.js'

// ms: how long the browser may take to give the card; how long a player waits before leaving means "it did not start";
// pictures: how many must be drawn after the loading screen.
export const patience=20000,impatient=30000,pictures=30
let left=0,since=0,leaving=false,over=false
const write=away=>{try{localStorage.setItem(startKey,JSON.stringify({left:left+(away?1:0),away}))}catch{}}
const arm=()=>{since=performance.now();write(false)}
export function settled(){since=0;try{localStorage.removeItem(startKey)}catch{}}
export function begin(before){left=before?.left||0;arm()}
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

export function watch(device){
  settled()
  let seen=0
  onFrame(1,()=>{if(!seen){seen=1;arm()}})
  onDrawn(1,()=>{if(seen&&G.begun&&seen<=pictures&&++seen>pictures)device.queue.onSubmittedWorkDone().then(()=>{if(!over)settled()},()=>{})})
  // Any reason, 'destroyed' too: the game itself never destroys the device of a running page.
  device.lost.then(info=>{if(!leaving)lost(info)})
}
async function lost(info){
  if(over)return
  over=true
  console.warn('[renderer] the WebGPU device was lost ('+(info?.reason||'unknown')+'): '+(info?.message||'')+'. Loading again with WebGL.')
  settled()
  try{localStorage.setItem(storeKey,'webgl')}catch{}
  // The next page must not start WebGPU, whatever its address says. Without sessionStorage the address itself says so.
  let kept=false
  try{sessionStorage.setItem(backKey,'new');kept=sessionStorage.getItem(backKey)==='new'}catch{}
  if(!kept)history.replaceState(history.state,'',location.pathname+withRenderer(location.search,'webgl')+location.hash)
  // The picture stands still from here on: say so, and do not walk on blindly.
  try{G.keys.clear();toast('WebGPU katkes. Laen mängu uuesti…')}catch{}
  await beforeReload()
  // Six slow map requests fill every connection to an HTTP/1.1 server, and the page itself waits behind them (seen: 30 s).
  window.stop()
  location.reload()
}
