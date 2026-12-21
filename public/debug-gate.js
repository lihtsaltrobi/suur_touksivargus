// Debug tools: only a local DEBUG=1 server says debug:true in its welcome (net.js). Then, and only then,
// the tools load, so players on the public server never download dev/debug.js.
import {onUi,net,renderer} from './game.js'
import {shaderChecks} from './renderer-rules.js'
let asked=false
onUi(995,()=>{
  if(!(net?.debug&&!asked))return
  asked=true;import('./debug.js').catch(e=>console.warn('debug tools',e))
  // B1686: a broken shader says why on a DEBUG server (renderer-rules.js shaderChecks).
  if(renderer?.debug)renderer.debug.checkShaderErrors=shaderChecks(location.search,(()=>{try{return localStorage.getItem('shaderChecks')}catch{return null}})(),true)
})
