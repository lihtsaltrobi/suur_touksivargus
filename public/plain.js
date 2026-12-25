// B1707: a scene drawn straight to the screen, still with its edges smoothed. The WebGL canvas has no multisampling of
// its own any more (main.js, renderer-rules.js canvasOptions): with the bloom, the occlusion, the TAA or the light in
// the mist on, the city is drawn into bloom.js's own 4× picture and only a full-screen pass reaches the canvas, so the
// canvas's 4× colour and depth (about 66 MB at 1920×1080) and its resolve every frame were spent for nothing.
// What is still drawn straight to the screen (bloom.js with every effect off, the join screen, the mirror in hair.js,
// a debug note's picture) comes here: it is drawn into a 4× multisampled framebuffer of the drawing buffer's size and
// resolved onto the canvas with one blit, the same work the browser did for the canvas's own multisampling. three.js
// draws into it as into the screen: a render target given this framebuffer (setRenderTargetFramebuffer) that counts
// as an XR target, so the tone mapping and the sRGB output are the screen's and every material keeps its program.
// A canvas that still has its own multisampling (localStorage canvasAA 'on', for comparing), WebGPU and WebGL1 draw
// straight to it as before.
import {T} from './art.js'

const kept=new WeakMap()
// What this renderer's canvas needs: null to draw straight to it, else the framebuffers (made on the first draw).
function stateOf(renderer){
  let s=kept.get(renderer)
  if(s!==undefined)return s
  s=null
  const gl=renderer.isWebGLRenderer&&renderer.getContext()
  const a=gl&&typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext&&gl.getContextAttributes()
  if(a&&!a.antialias){
    s={gl,format:a.alpha?gl.RGBA8:gl.RGB8,fb:null,color:null,depth:null,mid:null,midColor:null,width:0,height:0,samples:0,
      checked:false,copy:false,target:new T.WebGLRenderTarget(1,1,{depthBuffer:true,samples:0,generateMipmaps:false})}
    s.target.isXRRenderTarget=true;s.target.texture.colorSpace=T.SRGBColorSpace
    // The framebuffers belonged to the graphics the browser took away (B1582); made again on the next draw.
    renderer.domElement.addEventListener('webglcontextrestored',()=>{s.fb=s.color=s.depth=s.mid=s.midColor=null;s.width=s.height=0})
  }
  kept.set(renderer,s)
  return s
}
function storage(gl,rb,samples,format,width,height){
  gl.bindRenderbuffer(gl.RENDERBUFFER,rb)
  if(samples)gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,format,width,height)
  else gl.renderbufferStorage(gl.RENDERBUFFER,format,width,height)
  gl.bindRenderbuffer(gl.RENDERBUFFER,null)
}
function attach(state,gl,fb,colour,depth){
  state.bindFramebuffer(gl.FRAMEBUFFER,fb)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,colour)
  if(depth)gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
  state.bindFramebuffer(gl.FRAMEBUFFER,null)
}
// The 4× framebuffer at the drawing buffer's size, in the canvas's own format (a multisampled blit wants the same
// format on both sides). False while the graphics are away.
function fit(renderer,s){
  const gl=s.gl,width=gl.drawingBufferWidth,height=gl.drawingBufferHeight
  if(s.fb&&s.width===width&&s.height===height)return true
  if(gl.isContextLost())return false
  s.width=width;s.height=height
  const first=!s.fb
  if(first){
    s.fb=gl.createFramebuffer();s.color=gl.createRenderbuffer();s.depth=gl.createRenderbuffer()
    s.samples=Math.min(4,gl.getParameter(gl.MAX_SAMPLES)||0)
  }
  storage(gl,s.color,s.samples,s.format,width,height);storage(gl,s.depth,s.samples,gl.DEPTH_COMPONENT24,width,height)
  if(first)attach(renderer.state,gl,s.fb,s.color,s.depth)
  if(s.copy)between(renderer,s)
  s.target.setSize(width,height)
  return true
}
// When the browser will not resolve straight onto the canvas (checked once, on the first draw): resolved into a plain
// framebuffer first and copied from there.
function between(renderer,s){
  const gl=s.gl
  if(!s.mid){s.mid=gl.createFramebuffer();s.midColor=gl.createRenderbuffer()}
  storage(gl,s.midColor,0,s.format,s.width,s.height)
  attach(renderer.state,gl,s.mid,s.midColor,null)
}
// The framebuffers given back while the picture reaches the canvas some other way (bloom.js with an effect on, every
// frame; nothing to do when they are not there), so the effects' tiers do not keep a second 4× picture.
export function letGo(renderer){
  const s=kept.get(renderer)
  if(!s?.fb)return
  const gl=s.gl
  gl.deleteFramebuffer(s.fb);gl.deleteRenderbuffer(s.color);gl.deleteRenderbuffer(s.depth)
  if(s.mid){gl.deleteFramebuffer(s.mid);gl.deleteRenderbuffer(s.midColor)}
  s.fb=s.color=s.depth=s.mid=s.midColor=null;s.width=s.height=0
}
function blit(state,gl,from,to,[x,y,w,h]){
  state.bindFramebuffer(gl.READ_FRAMEBUFFER,from);state.bindFramebuffer(gl.DRAW_FRAMEBUFFER,to)
  gl.blitFramebuffer(x,y,x+w,y+h,x,y,x+w,y+h,gl.COLOR_BUFFER_BIT,gl.NEAREST)
}
const parts=[]
// Draws scene with camera onto the canvas. rect [x,y,w,h] in drawing-buffer pixels from the bottom left: only that part
// of the canvas, with the view fitted to it (hair.js's mirror).
export function plain(renderer,scene,camera,rect=null){
  const s=stateOf(renderer)
  if(!s||!fit(renderer,s)){
    renderer.smoothCanvas?.(true) // B1676: WebGPU
    if(!rect)return renderer.render(scene,camera)
    const ratio=renderer.getPixelRatio(),c=renderer.domElement
    // WebGPU counts the rows from the top.
    renderer.setViewport(rect[0]/ratio,(renderer.isWebGPURenderer?c.height-rect[1]-rect[3]:rect[1])/ratio,rect[2]/ratio,rect[3]/ratio)
    renderer.render(scene,camera)
    renderer.setViewport(0,0,c.width/ratio,c.height/ratio)
    return
  }
  const gl=s.gl,state=renderer.state,t=s.target,before=renderer.getRenderTarget(),area=rect||[0,0,s.width,s.height]
  // three.js keeps its state per context; after a restore it is new, so the framebuffer is given every time.
  renderer.setRenderTargetFramebuffer(t,s.fb)
  t.viewport.set(...area);t.scissorTest=false
  try{
    renderer.setRenderTarget(t)
    renderer.render(scene,camera)
    if(!s.checked){
      s.checked=true
      while(gl.getError()!==gl.NO_ERROR&&!gl.isContextLost());
      blit(state,gl,s.fb,null,area)
      if(gl.getError()!==gl.NO_ERROR){s.copy=true;between(renderer,s);console.warn('[plain] no multisampled blit onto this canvas; resolving through a copy')}
    }
    if(s.copy){blit(state,gl,s.fb,s.mid,area);blit(state,gl,s.mid,null,area)}
    else blit(state,gl,s.fb,null,area)
    // Nothing reads the 4× picture again, so the GPU need not keep it.
    state.bindFramebuffer(gl.READ_FRAMEBUFFER,s.fb)
    parts[0]=gl.COLOR_ATTACHMENT0;parts[1]=gl.DEPTH_ATTACHMENT
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,parts)
  }finally{
    // Both bindings back to the screen through three.js's state, so it knows them (exposure.js and flare.js read the
    // screen right after, when nothing else is bound).
    state.bindFramebuffer(gl.READ_FRAMEBUFFER,null);state.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null)
    renderer.setRenderTarget(before)
  }
}
// For the tests and measuring: whether the canvas is drawn through the 4× framebuffer, and how.
export function plainInfo(renderer){
  const s=kept.get(renderer)
  return s?{through:true,samples:s.samples,width:s.width,height:s.height,copy:s.copy,checked:s.checked,held:!!s.fb}:{through:false}
}
