// B1220, B1251: the light from behind (back-light-rules.js): the lit edge of people, animals and cars and the glow of
// leaves and cloth against the sun. A few lines in the shared light chunks, which only a material with BACK_LIT compiles
// (car-shine.js shine(), grove.js, facades.js awnings, flag.js, leaves.js), and one uniform for all of them.
import {T} from './art.js'
import {moonlit} from './clock.js'
import {backLight,backAt,patchPars,patchLights} from './back-light-rules.js'
import {today} from './weather.js'
import './csm.js'
import './cloudshade.js'
import './near-light.js'
import {G,w,onFrame,testApi,scene} from './game.js'

T.forWebGL(({ShaderChunk:C})=>{
  C.shadowmap_pars_fragment=patchPars(C.shadowmap_pars_fragment)
  C.lights_fragment_begin=patchLights(C.lights_fragment_begin)
})
let sun
export const back={on:true,now:null}
// After the clouds' shade (cloudshade.js 525): the sun as this frame has it.
onFrame(526,()=>{
  sun??=scene?.children.find(o=>o.isDirectionalLight&&o.castShadow)
  if(!sun)return
  const a=sun.position,b=sun.target.position,up=(a.y-b.y)/Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),cam=sun.shadow.camera
  const q=back.now=backAt({up,moon:moonlit(G.minutes),tier:G.quality??0,room:!!w.game||!back.on,cloud:today.cloud}),v=backLight.value
  v.x=q.rim;v.y=q.thin;v.z=1/(cam.far-cam.near);v.w=q.rim+q.thin>0?1:0
})
testApi({backLight:{state:back,light:backLight.value}})
