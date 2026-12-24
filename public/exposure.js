// B1307 + B1308: the brightness of the view follows how bright it is (exposure-rules.js). Right after the city is
// drawn, a few patches of the frame are copied into a buffer on the graphics card without waiting for it (a pixel
// pack buffer and a fence); a later frame reads them once they are there, at most five times a second. The
// exposure is a CSS brightness filter on the game canvas, so the HUD is untouched, and none at all at 1; grading.js
// puts it there together with the colour grade (B1305).
import {luma,adapt,exposure,patches} from './exposure-rules.js'
import {deep} from './light-rules.js'
import {lightNow} from './view.js'
import {readback,webgl2} from './readback.js'
import {G,onFrame,onDrawn,onSetup,testApi,renderer,canvas,p} from './game.js'

const v={luma:NaN,eye:NaN,shown:1,reads:0,off:''}
export const exposed=v
const pixels=readback()
let gl=null,last=-1,at=[],wide=0,high=0
// B1582: the buffers and the fence belonged to the graphics the browser took away.
onSetup(()=>canvas.addEventListener('webglcontextrestored',()=>{gl=null;pixels.forget()}))
onDrawn(500,()=>{
  if(v.off||!canvas)return
  if(!gl&&!(gl=webgl2(renderer))){v.off='no WebGL2';return}
  if(pixels.busy){
    const bytes=pixels.take()
    if(bytes){v.luma=luma(bytes);v.reads++}
    return
  }
  const now=performance.now()
  if(now-last<(G.halved?1000:200))return // B1982: there reading has waited 100 to 300 ms for the graphics now and then
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  if(w!==wide||h!==high){wide=w;high=h;at=patches(w,h)}
  if(pixels.copy(renderer,at))last=now
})
onFrame(521,dt=>{
  if(!canvas)return
  v.eye=adapt(v.eye,v.luma,dt)
  const e=v.eye>0?exposure(v.eye,lightNow.room||(p.room&&p.room!=='city')?0:deep(lightNow.day)):1
  if(Math.abs(e-v.shown)>=.005||(e===1)!==(v.shown===1))v.shown=e
})
testApi({exposure:v})
