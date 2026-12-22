// B1307 + B1308: the brightness of the view follows how bright it is (exposure-rules.js). Right after the city is
// drawn, a few patches of the frame are copied into a buffer on the graphics card without waiting for it (a pixel
// pack buffer and a fence); a later frame reads them once they are there, at most five times a second. The
// exposure is a CSS brightness filter on the game canvas, so the HUD is untouched, and none at all at 1; grading.js
// puts it there together with the colour grade (B1305).
import {luma,adapt,exposure,patches} from './exposure-rules.js'
import {deep} from './light-rules.js'
import {lightNow} from './view.js'
import {onFrame,onDrawn,onSetup,testApi,renderer,canvas,p} from './game.js'

const v={luma:NaN,eye:NaN,shown:1,reads:0,off:''}
export const exposed=v
let gl=null,buffer=null,bytes=null,fence=null,last=-1,at=[]
function start(){
  gl=renderer?.getContext?.()
  if(!gl||typeof WebGL2RenderingContext==='undefined'||!(gl instanceof WebGL2RenderingContext)){v.off='no WebGL2';return false}
  buffer=gl.createBuffer();return true
}
// B1582: the buffer and the fence belonged to the graphics the browser took away; the old fence never signals.
onSetup(()=>canvas.addEventListener('webglcontextrestored',()=>{gl=buffer=fence=bytes=null}))
onDrawn(500,()=>{
  if(v.off||!canvas||(!gl&&!start()))return
  const PACK=gl.PIXEL_PACK_BUFFER
  if(fence){
    const s=gl.clientWaitSync(fence,0,0)
    if(s!==gl.ALREADY_SIGNALED&&s!==gl.CONDITION_SATISFIED)return
    gl.deleteSync(fence);fence=null
    gl.bindBuffer(PACK,buffer);gl.getBufferSubData(PACK,0,bytes);gl.bindBuffer(PACK,null)
    v.luma=luma(bytes);v.reads++
  }
  const now=performance.now()
  if(now-last<200)return
  // Only the screen itself, as the city was just drawn to it.
  if(gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null)return
  last=now
  at=patches(gl.drawingBufferWidth,gl.drawingBufferHeight)
  const size=at.reduce((s,[,,w,h])=>s+w*h*4,0)
  if(!at.length)return
  gl.bindBuffer(PACK,buffer)
  if(!bytes||bytes.length!==size){bytes=new Uint8Array(size);gl.bufferData(PACK,size,gl.STREAM_READ)}
  let offset=0
  for(const [x,y,w,h] of at){gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,offset);offset+=w*h*4}
  gl.bindBuffer(PACK,null)
  fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
})
onFrame(521,dt=>{
  if(!canvas)return
  v.eye=adapt(v.eye,v.luma,dt)
  const e=v.eye>0?exposure(v.eye,lightNow.room||(p.room&&p.room!=='city')?0:deep(lightNow.day)):1
  if(Math.abs(e-v.shown)>=.005||(e===1)!==(v.shown===1))v.shown=e
})
testApi({exposure:v})
