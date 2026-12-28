// B1303 + B1304: the tone mapping (tone-rules.js) as a row in the settings (H), like the hit effects: Tavaline
// (B1573's roll-off, the default), Filmic (AgX), ACES or Väljas. Kept in this browser and applied at once: three.js
// builds the shaders anew for the new curve, so the picture may stop for a moment. view.js takes the exposure for
// the chosen curve each frame (exposureFor); the HUD and the grade (B1305) are CSS over the canvas and stay as they are.
import {modes,labels,known,mappings,storeKey} from './tone-rules.js'
import {setting} from './settings-list.js' // B2040
import {T} from './art.js'
import {testApi,renderer} from './game.js'

let mode=known(null)
try{mode=known(localStorage.getItem(storeKey))}catch{}
export const toneMode=()=>mode
// B1674: the same curves under WebGPU: webgpu-patch.js takes them from the shader chunk.
export const toneMapping=()=>T[mappings[mode]]
export function choose(m){
  mode=known(m)
  try{localStorage.setItem(storeKey,mode)}catch{}
  if(renderer)renderer.toneMapping=toneMapping()
}
setting({id:'tone',tab:'graafika',order:40,name:'Toonivastendus',help:'Kui eredad on valged seinad ja kui tume on vari.',
  items:modes.map(m=>[m,labels[m]]),now:()=>mode,pick:choose,reset:()=>choose(null)})
testApi({tone:{get mode(){return mode},choose,get mapping(){return renderer?.toneMapping},get exposure(){return renderer?.toneMappingExposure}}})
