// B2007: the setting "Joonistaja" in the Controls panel (H), and the notice after the game went back to WebGL by itself.
// Loaded by renderer.js when the panel is first opened or there is something to say. The row has the choice only when the browser gives
// a WebGPU adapter, else, on a computer that starts with WebGPU, it says why there is none; renderer.js does not ask at all on an Xbox (its graphics process crashes with WebGPU).
import {choice} from './renderer.js'
import {storeKey,startKey,backKey,offKey,withRenderer,faultKey,faultLine,startsWebGPU,ownOffKey} from './renderer-rules.js'
import {beforeReload} from './resume.js'
import {toast} from './hud.js'
import {G,onUi} from './game.js'

const names={webgpu:'WebGPU',webgl:'WebGL'}
let given=null,busy=false
const adapter=()=>given??=choice.use==='webgpu'?Promise.resolve(true):navigator.gpu.requestAdapter({powerPreference:'high-performance'}).then(a=>!!a,()=>false)
export async function show(){
  const has=await adapter()
  if(!has&&!startsWebGPU(navigator.userAgent))return
  const box=document.querySelector('#panel[open] #controlsSettings')
  if(!box||box.querySelector('.drawer'))return
  const p=document.createElement('p');p.className='drawer';p.lang='et'
  p.innerHTML=!has?'Joonistaja: WebGL <small>Brauser ei anna mängule praegu WebGPU-d. Kui see varem töötas, sulge brauser täiesti ja ava uuesti.</small>':'Joonistaja: '+Object.keys(names).map(k=>'<button data-drawer='+k+' aria-pressed='+(k===choice.use)+'>'+names[k]+'</button>').join(' ')+' <small>Kui pilt on vigane või mäng hakib, proovi teist. Valik laeb mängu uuesti.</small>'
  let fault='';try{fault=faultLine(JSON.parse(localStorage.getItem(faultKey)||'null'))}catch{}
  if(fault){const s=document.createElement('small');s.style.display='block';s.style.userSelect='text';s.textContent=fault;p.append(s)}
  p.addEventListener('click',e=>{const k=e.target.closest('[data-drawer]')?.dataset.drawer;if(k)choose(k)})
  const after=box.querySelector('.gfx')
  if(after)after.after(p);else box.prepend(p)
}
export async function choose(mode){
  if(busy)return
  let kept=false
  try{localStorage.setItem(storeKey,mode);localStorage.removeItem(startKey);localStorage.removeItem(offKey);localStorage.removeItem(ownOffKey);kept=localStorage.getItem(storeKey)===mode}catch{}
  if(mode===choice.use)return
  busy=true
  // The player's own choice: it takes away the address's word and the mark of an earlier loss. A browser that keeps
  // nothing gets it in the address.
  try{sessionStorage.removeItem(backKey)}catch{}
  const search=withRenderer(location.search,kept?null:mode)
  if(search!==location.search)history.replaceState(history.state,'',location.pathname+search+location.hash)
  toast('Joonistaja: '+names[mode]+'. Laen mängu uuesti…')
  await beforeReload()
  window.stop()
  location.reload()
}
// Once the loading screen is gone, where the player sees it. Many messages come at that moment and push one another out,
// so it is said again (at most five times) until it has stood on the screen for two seconds.
let told='',tries=0,at=0,seen=0,last=0
export function say(text){
  const first=!told
  told=text;tries=at=seen=0
  if(first)onUi(6,()=>{
    if(!G.begun||tries>5||seen>=2000)return
    const now=performance.now(),box=document.getElementById('toast')
    if(!box.hidden&&box.textContent.startsWith(told.slice(0,12)))seen+=Math.min(300,now-last)
    else if(now-at>6000||!at){at=now;if(++tries<=5)toast(told)}
    last=now
  })
}
