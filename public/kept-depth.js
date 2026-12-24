// B1837: the near shadow map's still part (csm.js, shadow-rules.js keptBy): a second depth picture of the map's size and
// format. three.js clears the map each time it draws into it; under() has that one clear copy instead: the map just
// drawn into the kept picture when it is new, else the kept picture into the map. One blit, no draw calls.
import {T} from './art.js'

// B1982: three.js draws a shadow map into a target with a colour picture too, four bytes a texel that nobody reads: only
// the depth is. WebGL wants one there, so it gets the smallest, a byte a texel. three.js makes the target when it first
// draws (and again when the size changes) and hands it to shadow.map, which is where it is caught, before it is used.
export function slimColor(shadow){
  let map=shadow.map
  Object.defineProperty(shadow,'map',{configurable:true,enumerable:true,get:()=>map,set(v){
    if(v?.depthTexture===null&&v.texture?.format===T.RGBAFormat)v.texture.format=T.RedFormat
    map=v
  }})
}
export function keptDepth(renderer){
  let store=null
  const fb=t=>t&&renderer.properties.get(t).__webglFramebuffer
  // Whether the kept picture belongs to this map (its size, and the graphics it was made on).
  const ready=map=>!!map&&!!store&&store.width===map.width&&store.height===map.height&&!!fb(store)&&!!fb(map)
  function make(map){
    if(ready(map))return
    store?.depthTexture?.dispose();store?.dispose()
    const d=map.depthTexture
    store=new T.WebGLRenderTarget(map.width,map.height,{generateMipmaps:false,format:T.RedFormat})
    store.depthTexture=new T.DepthTexture(map.width,map.height,d.type)
    store.depthTexture.format=d.format;store.depthTexture.name='Varju paigalseisev osa'
    renderer.initRenderTarget(store)
  }
  function copy(from,to,back,size){
    const gl=renderer.getContext(),state=renderer.state
    state.bindFramebuffer(gl.READ_FRAMEBUFFER,from);state.bindFramebuffer(gl.DRAW_FRAMEBUFFER,to)
    state.buffers.depth.setMask(true)
    gl.blitFramebuffer(0,0,size.width,size.height,0,0,size.width,size.height,gl.DEPTH_BUFFER_BIT,gl.NEAREST)
    state.bindFramebuffer(gl.READ_FRAMEBUFFER,null);state.bindFramebuffer(gl.DRAW_FRAMEBUFFER,back)
  }
  return {ready,
    // Draws over the kept picture. fresh: map holds the still things as just drawn, and is kept first.
    under(map,fresh,draw){
      if(fresh)make(map)
      const own=Object.hasOwn(renderer,'clear'),clear=renderer.clear
      renderer.clear=()=>{const m=fb(map),s=fb(store);fresh?copy(m,s,m,map):copy(s,m,m,map)}
      try{draw()}finally{if(own)renderer.clear=clear;else delete renderer.clear}
    }}
}
