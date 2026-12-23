// B1837: no frame waits for a shader program. A thing drawn for the first time with a program the driver is still
// building used to hold the whole game until it was built: 0.3 to 3 s, several times in the first half minute on an AMD
// 780M with an empty shader cache, and the players' own reports have half a second in every tenth minute (/pace). Most
// programs are made ahead (precompile.js), but every state a thing can come in cannot be foreseen. Here such a thing is
// left out of the picture, or its shadow out of the map, until its program is there: it appears a moment later and the
// game goes on.
// three.js asks a new program for its uniforms right at the start of drawing a thing, before it has changed anything
// (setProgram in renderBufferDirect); there the question is refused by throwing, and renderBufferDirect's wrapper takes
// the thing as not drawn. What was in the picture before (its material got another program) does wait as before: it
// would vanish. So do the effects' full-screen passes and anything drawn in a scene of its own: no picture at all is worse.
import {gate,most,patience,shadeKind} from './patient-rules.js'
import {isWebGPU} from './renderer-rules.js'
import {G,testApi} from './game.js'

const refused={},shown=new WeakSet()
// programs: made in all; held: how many times a thing was not drawn for want of its program.
export const stats={programs:0,held:0}
// All plain things cast their shadow with one depth material of three.js's. It went back and forth between instanced and
// single ones, and each time its program was looked up by everything three.js knows, the number of lamps too, which a
// shadow does not depend on: a headlamp lit or another tier of the sky, and all of them were built again. So each kind has
// a material of its own here, whose program stays.
const kinds=new Map()
function shader(material,object,geometry){
  if(!material.isMeshDepthMaterial||material.alphaTest||material===object.customDepthMaterial)return material
  const k=shadeKind(object,geometry)
  let own=kinds.get(k)
  if(!own){kinds.set(k,own=material.clone());own.map=own.alphaMap=own.displacementMap=null}
  own.side=material.side;own.wireframe=material.wireframe
  return own
}
// shadows(): called when a shadow left out earlier can be drawn, for the maps that are kept (csm.js).
export function patient(renderer,scene,shadows=()=>{}){
  if(isWebGPU(renderer))return
  const gates=gate(),draw=renderer.renderBufferDirect
  let asking=false,shade=false,hooked=null,frame=-1,fresh=0,again=false
  // Every program three.js makes goes on this list; after a lost context there is a new list.
  const hook=()=>{
    hooked=renderer.info.programs
    const push=hooked.push
    hooked.push=function(q){
      const uniforms=q.getUniforms,made=performance.now()
      let known=false,left=false,wanted=0
      stats.programs++;fresh++
      q.getUniforms=function(){
        if(!known){
          const now=asking&&performance.now()
          if(asking&&!gates.may(made,wanted||=now,()=>q.isReady(),frame,now)){
            left||=shade
            throw refused
          }
          known=true
          if(left)shadows()
        }
        return uniforms.call(this)
      }
      return push.call(this,q)
    }
  }
  hook()
  renderer.renderBufferDirect=function(camera,root,geometry,material,object,group){
    if(renderer.info.programs!==hooked)hook()
    shade=root===null
    if(shade)material=shader(material,object,geometry)
    if(!patience.on)return draw.call(this,camera,root,geometry,material,object,group)
    if(!shade&&(root!==scene||shown.has(object)))return draw.call(this,camera,root,geometry,material,object,group)
    // B1916: the game's clock stands still on the welcome screen, where three.js's own count of frames tells them apart:
    // with one "frame" for the whole of it, whatever came fourth never appeared there.
    const at=G.elapsed||renderer.info.render.frame
    if(frame!==at){frame=at;fresh=0;if(again){again=false;shadows()}}
    if(fresh>=most&&!renderer.properties.get(material).currentProgram){if(shade)again=true;stats.held++;return}
    asking=true
    try{draw.call(this,camera,root,geometry,material,object,group);if(!shade)shown.add(object)}
    catch(e){if(e!==refused)throw e;stats.held++}
    finally{asking=false}
  }
}
testApi({patient:stats})
