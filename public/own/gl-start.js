// own/gl-start.js (B2307, docs/own-gl.md): a card for our own renderer where the browser has no WebGPU (or ?renderer=own-gl): WebGL2 behind the same calls. renderer.js
// loads it only then, and with it the translator of our programs. Null when the browser has no WebGL2 that will do.
import {compiled,translator,beside} from './gl-text.js'
import {glAdapter} from './gl-device.js'

export async function glCard(canvas){
  // (First what comes over the network: a canvas that has given its context can give no other.)
  const module=await compiled(),translate=await translator(module)
  // localStorage ownGlCheck: 1 looks for WebGL's errors after each picture, 2 after each order; both slow, for finding faults.
  let check=0;try{check=+localStorage.getItem('ownGlCheck')||0}catch{}
  return glAdapter(canvas,{check,text:{translate,beside:beside(module,translate)}})
}
