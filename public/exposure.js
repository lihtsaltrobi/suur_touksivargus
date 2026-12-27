// B1307 + B1308: the brightness of the view follows how bright it is (exposure-rules.js). Right after the city is
// drawn, a few patches of the frame are copied into a buffer on the graphics card without waiting for it (a pixel
// pack buffer and a fence); a later frame reads them once they are there, at most five times a second. The
// exposure goes into the tone mapping's (view.js, by lightNow.eye), so the HUD is untouched; the sky, the halos and the
// LED walls, which are drawn without tone mapping, keep their brightness.
import {luma,adapt,exposure,patches,gain,bare} from './exposure-rules.js'
import {deep} from './light-rules.js'
import {lightNow} from './view.js'
import {readback,surface} from './readback.js'
import {G,onFrame,onDrawn,onSetup,testApi,renderer,canvas,p} from './game.js'

const v={luma:NaN,eye:NaN,shown:1,reads:0,off:''}
export const exposed=v
const pixels=readback()
let gl=null,last=-1,at=[],wide=0,high=0,drawnWith=1
// B1582: the buffers and the fence belonged to the graphics the browser took away.
onSetup(()=>canvas.addEventListener('webglcontextrestored',()=>{gl=null;pixels.forget()}))
// B1982: what was copied is taken before a picture is drawn, not after: Chrome's graphics process answers only once it has gone
// through all it was sent (readback.js), and right after the drawing that is a whole picture more.
onFrame(1,()=>{
  const bytes=pixels.busy&&pixels.take()
  if(bytes){v.luma=bare(luma(bytes),drawnWith);v.reads++}
})
onDrawn(500,()=>{
  if(v.off||!canvas)return
  if(!gl&&!(gl=surface(renderer))){v.off='no WebGL2';return}
  if(pixels.busy)return
  const now=performance.now()
  if(now-last<(G.halved?1000:200))return // B1982: there reading has waited 100 to 300 ms for the graphics now and then
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  if(w!==wide||h!==high){wide=w;high=h;at=patches(w,h)}
  if(pixels.copy(renderer,at)){last=now;drawnWith=v.shown}
})
onFrame(521,dt=>{
  if(!canvas)return
  v.eye=adapt(v.eye,v.luma,dt)
  const e=v.eye>0?exposure(v.eye,lightNow.room||(p.room&&p.room!=='city')?0:deep(lightNow.day)):1
  if(Math.abs(e-v.shown)>=.005||(e===1)!==(v.shown===1))v.shown=e
  lightNow.eye=gain(v.shown)
},{turn:true})
testApi({exposure:v})
