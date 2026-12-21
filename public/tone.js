// B1303 + B1304: the tone mapping (tone-rules.js) as a row in the Controls panel (H), like the hit effects: Tavaline
// (B1573's roll-off, the default), Filmic (AgX), ACES or Väljas. Kept in this browser and applied at once: three.js
// builds the shaders anew for the new curve, so the picture may stop for a moment. view.js takes the exposure for
// the chosen curve each frame (exposureFor); the HUD, the exposure (B1307) and the grade (B1305) are CSS over the
// canvas and stay as they are.
import {modes,labels,known,mappings,storeKey} from './tone-rules.js'
import {T} from './art.js'
import {isWebGPU,toneFor} from './renderer-rules.js'
import {onSetup,testApi,renderer,w} from './game.js'

let mode=known(null)
try{mode=known(localStorage.getItem(storeKey))}catch{}
export const toneMode=()=>mode
// B1673: WebGPU has no ShaderChunk for the roll-off, so it takes the nearest built-in curve (renderer-rules.js).
export const toneMapping=()=>T[toneFor(mappings[mode],isWebGPU(renderer))]
export function choose(m){
  mode=known(m)
  try{localStorage.setItem(storeKey,mode)}catch{}
  if(renderer)renderer.toneMapping=toneMapping()
  mark()
}
const row=()=>'<p class=tone>Toonivastendus: '+modes.map(m=>'<button data-tone='+m+'>'+labels[m]+'</button>').join(' ')+'</p>'
function mark(){for(const b of document.querySelectorAll('[data-tone]'))b.setAttribute('aria-pressed',String(b.dataset.tone===mode))}
onSetup(()=>{
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-tone]')
    if(b){choose(b.dataset.tone);w?.toast?.('Toonivastendus: '+labels[mode])}
  })
  document.getElementById('keys')?.addEventListener('click',()=>queueMicrotask(()=>{
    const box=document.querySelector('#panel[open] #controlsSettings')
    if(box&&!box.querySelector('.tone'))box.insertAdjacentHTML('beforeend',row())
    mark()
  }))
})
testApi({tone:{get mode(){return mode},choose,get mapping(){return renderer?.toneMapping},get exposure(){return renderer?.toneMappingExposure}}})
