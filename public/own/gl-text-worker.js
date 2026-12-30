// own/gl-text-worker.js (B2307): translates the programs' texts for WebGL2 beside the picture (gl-text.js). The first message brings the compiled translator.
import {translator} from './gl-text.js'
let ready=null
addEventListener('message',async({data:{module,id,code,vertex,entry}})=>{
  if(module){ready=translator(module);return}
  try{postMessage({id,answer:(await ready)(code,vertex,entry)})}catch(e){postMessage({id,wrong:e.message||String(e)})}
})
