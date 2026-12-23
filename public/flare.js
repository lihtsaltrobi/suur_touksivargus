// B1314: a moderate lens flare (flare-rules.js) in the #flare layer between the view and the HUD. Each frame the
// sun is projected onto the view; when it is there by day, right after the city is drawn a 6 × 6 patch round it is
// copied into a buffer on the graphics card without waiting (as exposure.js does) and read on a later frame to see
// how much of the sun's disc (B1206) it shows. The pieces are blurred circles added on top of the view (screen blending).
import {T} from './art.js'
import {pieces,at,inView,strength,seenIn,ease} from './flare-rules.js'
import {sunDisc,daylightAt} from './clock.js'
import {onFrame,onDrawn,onSetup,testApi,G,p,camera,renderer} from './game.js'

const layer=typeof document!=='undefined'?document.getElementById('flare'):null
const v={sun:null,seen:0,shown:0,reads:0,off:''}
const way=new T.Vector3(),eye=new T.Vector3()
let spots=[],gl=null,buffer=null,bytes=new Uint8Array(6*6*4),fence=null,last=-1
if(layer)spots=pieces.map(q=>{const i=document.createElement('i');i.style.background=`radial-gradient(circle,rgba(${q.color},1) 0%,rgba(${q.color},.35) 35%,rgba(${q.color},0) 70%)`;layer.append(i);return i})
onFrame(522,dt=>{
  if(!layer)return
  const day=p.room==='city'?daylightAt(G.minutes):0,s=sunDisc(G.minutes)
  camera.getWorldPosition(eye);way.set(s.x,s.y,s.z).multiplyScalar(500).add(eye).project(camera)
  v.sun=day>.5&&s.y>0?{x:way.x,y:way.y,z:way.z}:null
  if(!inView(v.sun))v.seen=0
  const want=strength(v.sun,v.seen,day)
  v.shown=ease(v.shown,want,dt)
  if(v.shown<.01){if(layer.style.display!=='none')layer.style.display='none';return}
  if(layer.style.display!=='block')layer.style.display='block' // the style sheet hides it until then
  const W=innerWidth,H=innerHeight
  pieces.forEach((q,i)=>{const c=at(v.sun||{x:0,y:0},q.t),d=q.size*H,el=spots[i]
    el.style.width=el.style.height=d+'px'
    el.style.transform=`translate(${((c.x+1)/2*W-d/2).toFixed(1)}px,${((1-c.y)/2*H-d/2).toFixed(1)}px)`
    el.style.opacity=(q.alpha*v.shown).toFixed(3)})
})
// B1582: as in exposure.js, a fence of the graphics taken away never signals.
onSetup(()=>renderer.domElement.addEventListener('webglcontextrestored',()=>{gl=buffer=fence=null}))
onDrawn(510,()=>{
  if(v.off||!v.sun||!inView(v.sun))return
  if(!gl){gl=renderer?.getContext?.();if(!gl||typeof WebGL2RenderingContext==='undefined'||!(gl instanceof WebGL2RenderingContext)){v.off='no WebGL2';return}buffer=gl.createBuffer()}
  const PACK=gl.PIXEL_PACK_BUFFER
  if(fence){
    const r=gl.clientWaitSync(fence,0,0)
    if(r!==gl.ALREADY_SIGNALED&&r!==gl.CONDITION_SATISFIED)return
    gl.deleteSync(fence);fence=null
    gl.bindBuffer(PACK,buffer);gl.getBufferSubData(PACK,0,bytes);gl.bindBuffer(PACK,null)
    v.seen=seenIn(bytes);v.reads++
  }
  const now=performance.now()
  if(now-last<100||gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null)return
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,x=Math.round((v.sun.x+1)/2*w)-3,y=Math.round((v.sun.y+1)/2*h)-3
  // Just off the view: nothing to read, the sun counts as hidden.
  if(x<0||y<0||x+6>w||y+6>h){v.seen=0;return}
  last=now
  gl.bindBuffer(PACK,buffer);gl.bufferData(PACK,bytes.length,gl.STREAM_READ);gl.readPixels(x,y,6,6,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(PACK,null)
  fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
})
testApi({flare:v})
