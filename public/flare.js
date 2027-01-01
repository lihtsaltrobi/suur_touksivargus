// B1314: a moderate lens flare (flare-rules.js) in the #flare layer between the view and the HUD. Each frame the
// sun is projected onto the view; when it is there by day, right after the city is drawn a 6 × 6 patch round it is
// copied without waiting for the graphics card (readback.js, as exposure.js does) and read on a later frame to see
// how much of the sun's disc (B1206) it shows. The pieces are blurred circles added on top of the view (screen blending).
import {T} from './art.js'
import {pieces,at,inView,strength,seenIn,ease} from './flare-rules.js'
import {sunDisc,daylightAt} from './clock.js'
import {readback,surface} from './readback.js'
import {finishing,corner} from './finish-rules.js' // B2431: our own renderer adds the pieces itself (finish.js)
import {v as edge} from './vignette.js'
import {onFrame,onDrawn,onSetup,testApi,G,p,camera,renderer,seldom} from './game.js'

const layer=typeof document!=='undefined'?document.getElementById('flare'):null
export const v={sun:null,seen:0,shown:0,reads:0,off:''}
const way=new T.Vector3(),eye=new T.Vector3()
const pixels=readback(),patch=[[0,0,6,6]]
let spots=[],gl=null,last=-1
if(layer)spots=pieces.map(q=>{const i=document.createElement('i');i.style.background=`radial-gradient(circle,rgba(${q.color},1) 0%,rgba(${q.color},.35) 35%,rgba(${q.color},0) 70%)`;layer.append(i);return i})
onFrame(1,()=>{ // B1982: before the drawing, as exposure.js
  const bytes=pixels.busy&&pixels.take()
  if(bytes){v.seen=seenIn(bytes,finishing()&&v.sun?.97-corner((v.sun.x+1)/2,(v.sun.y+1)/2,edge.now||0):1);v.reads++}
})
onFrame(522,dt=>{
  if(!layer)return
  const day=p.room==='city'?daylightAt(G.minutes):0,s=sunDisc(G.minutes)
  camera.getWorldPosition(eye);way.set(s.x,s.y,s.z).multiplyScalar(500).add(eye).project(camera)
  v.sun=day>.5&&s.y>0?{x:way.x,y:way.y,z:way.z}:null
  if(!inView(v.sun))v.seen=0
  const want=strength(v.sun,v.seen,day)
  v.shown=ease(v.shown,want,dt)
  if(finishing()){if(layer.style.display!=='none')layer.style.display='none';return v.sun||v.shown>.01?undefined:seldom}
  if(v.shown<.01){if(layer.style.display!=='none')layer.style.display='none';return v.sun?undefined:seldom} // B1982: at night, indoors
  if(layer.style.display!=='block')layer.style.display='block' // the style sheet hides it until then
  const W=innerWidth,H=innerHeight
  pieces.forEach((q,i)=>{const c=at(v.sun||{x:0,y:0},q.t),d=q.size*H,el=spots[i]
    el.style.width=el.style.height=d+'px'
    el.style.transform=`translate(${((c.x+1)/2*W-d/2).toFixed(1)}px,${((1-c.y)/2*H-d/2).toFixed(1)}px)`
    el.style.opacity=(q.alpha*v.shown).toFixed(3)})
})
// B1582: as in exposure.js, the graphics taken away took the buffers and the fence along.
onSetup(()=>renderer.domElement.addEventListener('webglcontextrestored',()=>{gl=null;pixels.forget()}))
onDrawn(510,()=>{
  if(v.off||!v.sun||!inView(v.sun))return
  if(!gl&&!(gl=surface(renderer))){v.off='no WebGL2';return}
  if(pixels.busy)return
  const now=performance.now()
  if(now-last<(G.halved?500:100))return // B1982
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,x=Math.round((v.sun.x+1)/2*w)-3,y=Math.round((v.sun.y+1)/2*h)-3
  // Just off the view: nothing to read, the sun counts as hidden.
  if(x<0||y<0||x+6>w||y+6>h){v.seen=0;return}
  patch[0][0]=x;patch[0][1]=y
  if(pixels.copy(renderer,patch))last=now
})
testApi({flare:v})
