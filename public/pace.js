// B1385: once a minute the game tells the server how smoothly it ran: frames a second, hitches, how much the
// graphics card holds. Numbers only, no names; anyone can read the last ones at /pace. Rules: pace-rules.js.
import {every,summary,freezes,card} from './pace-rules.js'
import {level} from './quality.js'
import {passed} from './card-lag.js'
import {G,w,p,net,renderer,onFrame,onSetup,testApi} from './game.js'
import {isWebGPU} from './renderer-rules.js'
import {choice} from './renderer.js'

const times=new Float32Array(7200),work=new Float32Array(7200)
let n=0,before=0,sent=0,maker='teadmata',last=null,programs=0
// B2456: how many seconds after the first picture something was last drawn in a plain look, for its own program was not made yet (own/frame.js stood).
let began=0,stands=0,plain=0
const stood=freezes()
const round=v=>Math.round(v/300)*300
function report(lost){
  const s=summary(times.subarray(0,n)),cpu=summary(work.subarray(0,n))?.ms,held=stood.take();n=0
  if(!s&&!lost)return
  const {memory}=renderer.info,render=renderer.info.last||renderer.info.render
  last={...s,...held,cpu,card:maker,sharp:level(),w:innerWidth,h:innerHeight,dpr:devicePixelRatio,
    calls:render.drawCalls??render.calls,tri:render.triangles,tex:memory.textures,geo:memory.geometries,heap:(performance.memory?.usedJSHeapSize||0)/1048576,
    cores:navigator.hardwareConcurrency||0,near:w.others.length,x:round(p.x),z:round(p.z),room:w.game?1:0,gpu:isWebGPU(renderer)?renderer.backend.device.isGl?3:2:0,...renderer.stats?.failed?{bad:renderer.stats.failed}:{},...renderer.stats?.stood?{plain}:{},passed:passed(),build:document.body.dataset.build||'local',...lost?{lost:1}:{}}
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
  if(G.passed){if(sent&&performance.now()>=sent)stood.add(G.spent,0);return} // B1982: that frame drew nothing (card-lag.js)
  const now=performance.now(),ms=now-before;before=now;began||=now
  const held=renderer.stats?.stood||0;if(held!==stands){stands=held;plain=(now-began)/1000}
  // The first seconds only load the city.
  sent||=now+10000
  const count=renderer.info.programs?.length||0,made=count-programs;programs=count
  if(now<sent||document.hidden)return
  stood.add(G.spent,made)
  if(n<times.length){work[n]=G.spent;times[n++]=G.halved?ms/(G.frames||1):ms}
  if(now-sent>=every){sent=now;report()}
})
testApi({pace:{report,get last(){return last}}})
