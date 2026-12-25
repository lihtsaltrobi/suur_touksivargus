// B1674: patient.js for WebGPU: no frame waits for a render pipeline. three.js makes a new thing's pipeline in the middle of
// the frame that draws it first, and everything drawn after it waits for the driver: a drive stood still for up to 3 s.
// Here such a pipeline is made beside the game (createRenderPipelineAsync) and the thing is left out of the picture, or its
// shadow out of the map, until it is there. The same things as under WebGL do wait: what was in the picture before (it
// would vanish), the effects' full-screen passes (a scene of their own), and everything behind the loading screen. A
// road and the ground are drawn with their stand-in meanwhile (stand-in.js).
import {patience} from './patient-rules.js'
import {standIn,hasStandIn} from './stand-in.js'

export function gpuPatient(renderer,scene,shadows,stats){
  const {backend}=renderer,make=backend.createRenderPipeline,draw=backend.draw,shown=new WeakMap()
  const pass=o=>o.camera.isOrthographicCamera?2:1,was=o=>((shown.get(o.object)??0)&pass(o))>0
  let standing=false
  backend.createRenderPipeline=function(o,promises){
    stats.programs++
    if(promises||!patience.on||o.scene!==scene||standing||was(o))return make.call(this,o,promises)
    const made=[],shade=pass(o)===2,q=this.get(o.pipeline)
    make.call(this,o,made)
    stats.waiting=(stats.waiting??0)+1
    // One that failed stays without a pipeline and is never drawn, as three.js does with an error of its own.
    Promise.all(made).then(()=>{stats.waiting--;if(!q.pipeline)q.error=true;else if(shade)shadows()})
  }
  backend.draw=function(o,info){
    const q=this.get(o.pipeline)
    if(q.pipeline||q.error){
      if(o.scene===scene&&!standing)shown.set(o.object,(shown.get(o.object)??0)|pass(o))
      return draw.call(this,o,info)
    }
    stats.held++
    if(standing||pass(o)===2||!hasStandIn(o.material))return
    // info.frame: under WebGPU info.render.frame stays 0, and by that the stand-in kept its first light, a day's
    // grass by night.
    const plain=standIn(o.material,renderer.info.frame)
    if(!plain)return
    standing=true
    try{renderer._renderObjectDirect(o.object,plain,o.scene,o.camera,o.lightsNode,o.group,o.clippingContext,o.passId);stats.stood++}finally{standing=false}
  }
}
