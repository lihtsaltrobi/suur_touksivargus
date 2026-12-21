// B1385: once a minute the game tells the server how smoothly it ran: frames a second, hitches, how much the
// graphics card holds. Numbers only, no names; anyone can read the last ones at /pace. Rules: pace-rules.js.
import {every,summary,card} from './pace-rules.js'
import {level} from './quality.js'
import {G,w,p,net,renderer,onFrame,onSetup,testApi} from './game.js'
import {isWebGPU} from './renderer-rules.js'
import {choice} from './renderer.js'

const times=new Float32Array(7200),work=new Float32Array(7200)
let n=0,before=0,sent=0,maker='teadmata',last=null
const round=v=>Math.round(v/300)*300
function report(lost){
  const s=summary(times.subarray(0,n)),cpu=summary(work.subarray(0,n))?.ms;n=0
  if(!s&&!lost)return
  const {render,memory}=renderer.info
  last={...s,cpu,card:maker,sharp:level(),w:innerWidth,h:innerHeight,dpr:devicePixelRatio,
    calls:render.calls,tri:render.triangles,tex:memory.textures,geo:memory.geometries,heap:(performance.memory?.usedJSHeapSize||0)/1048576,
    cores:navigator.hardwareConcurrency||0,near:w.others.length,x:round(p.x),z:round(p.z),...lost?{lost:1}:{}}
  net.send({pace:last})
}
onSetup(()=>{
  // B1673: WebGPU tells the card through its adapter (renderer.js), not a WebGL extension.
  if(isWebGPU(renderer)){const a=choice.adapter||{};maker=card([a.vendor,a.architecture,a.description].filter(Boolean).join(' '));return}
  const gl=renderer.getContext(),more=gl.getExtension('WEBGL_debug_renderer_info')
  maker=card(gl.getParameter(more?more.UNMASKED_RENDERER_WEBGL:gl.RENDERER))
  // The card gave up (B1383): what it held then is worth knowing.
  renderer.domElement.addEventListener('webglcontextlost',()=>report(true))
})
onFrame(2,()=>{
  const now=performance.now(),ms=now-before;before=now
  // The first seconds only load the city.
  sent||=now+10000
  if(now<sent||document.hidden)return
  if(n<times.length){work[n]=G.spent;times[n++]=ms}
  if(now-sent>=every){sent=now;report()}
})
testApi({pace:{report,get last(){return last}}})
