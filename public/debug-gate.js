// Debug tools: only a local DEBUG=1 server says debug:true in its welcome (net.js). Then, and only then,
// the tools load, so players on the public server never download dev/debug.js.
import {onUi,net} from './game.js'
let asked=false
onUi(995,()=>{if(net?.debug&&!asked){asked=true;import('./debug.js').catch(e=>console.warn('debug tools',e))}})
