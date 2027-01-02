// B1253, B1254: aerial perspective (aerial-rules.js). The fog chunks every lit, basic and sprite material, the sea and
// the ponds share get the haze: far colours greyed and laid under the sky's horizon colour the way they are seen, by
// distance and less from high up; and the fog goes into the sky's own colour in its direction. No pass and no draw
// of its own: a few lines in the shaders, the numbers in shared uniforms set here once a frame. The skyline
// (skyline.js) calls the same functions from its own fog. Off indoors and in the minigames (w.game), as the mist.
import {T} from './art.js'
import {airAt,stretch,AIR,chunks,patchFog} from './aerial-rules.js'
import {skyAt,overcastAt} from './sky-rules.js'
import {sunDisc,moonDisc,moonPhase,phaseLight} from './clock.js'
import {today,visibility,thinner} from './weather.js'
import {lightNow} from './view.js'
import {mist} from './mist.js'
import {now} from './season.js'
import {seaMaterial,pondMaterial,waterLight,waterLamp,waterState} from './sea.js'
import {onFrame,testApi,G,w,net,town,scene,camera} from './game.js'

// Plain objects, shared by reference by every material's copy (as in mist.js); linear colours, as the dome's.
const v3=()=>({value:{x:0,y:0,z:0}}),v4=()=>({value:{x:0,y:0,z:0,w:0}})
const uniforms={aerialZenith:v3(),aerialMid:v3(),aerialHorizon:v3(),aerialGlow:v3(),aerialSun:v4(),aerialAir:v4(),aerialTone:v4()}
T.everywhere(({ShaderChunk:C,ShaderLib,UniformsLib})=>{
  C.fog_pars_vertex+=chunks.parsVertex
  C.fog_vertex+=chunks.vertex
  C.fog_pars_fragment+=chunks.parsFragment
  C.fog_fragment=patchFog(C.fog_fragment)
  for(const s of Object.values(ShaderLib))if(s.uniforms.fogColor)Object.assign(s.uniforms,uniforms)
  Object.assign(UniformsLib.fog,uniforms)
})
for(const m of [seaMaterial,pondMaterial])Object.assign(m.uniforms,uniforms)

const c=new T.Color(),weatherFog={}
const put=(u,hex)=>{c.setHex(hex);Object.assign(u.value,{x:c.r,y:c.g,z:c.b})}
export const aerial={on:true,air:uniforms.aerialAir.value,tone:uniforms.aerialTone.value,now:null,base:0}
onFrame(598,()=>{
  if(!scene?.fog||!camera)return
  if(w.game){aerial.tone.x=0;aerial.air.x=0;aerial.now=null;return}
  // The sky as the dome has it this frame (view.js: the daylight with a room's own light, the weather).
  const day=lightNow.sky,s=skyAt({day,cloud:today.cloud,flash:today.flash}),u=uniforms
  put(u.aerialZenith,s.zenith);put(u.aerialMid,s.mid);put(u.aerialHorizon,s.horizon);put(u.aerialGlow,s.glow)
  const sun=sunDisc(G.minutes);Object.assign(u.aerialSun.value,{x:sun.x,y:sun.y,z:sun.z,w:s.glowStrength})
  // B1206: the glitter lies under the sun in the sky, after dusk under the moon. Clouds hide both.
  const cloud=overcastAt(today.cloud),moon=day<.25,dir=moon?moonDisc(G.minutes):sun
  const power=moon?.055*(1-4*day)*phaseLight(moonPhase(net.now(),net.epoch)):4*T.MathUtils.smoothstep(sun.y,-.05,.06)
  waterLight.value.set(dir.x,dir.y,dir.z,power*(1-cloud)**2)
  waterState.value.set(day,Math.max(cloud,today.rain),G.quality??0,.45+.35*today.rain)
  const lamp=G.streetLight
  if(lamp?.level)waterLamp.value.copy(lamp.at).setW(lamp.level)
  else waterLamp.value.w=0
  if(!aerial.on){aerial.tone.x=0;aerial.air.x=0;aerial.now=null;return}
  const a=aerial.now=airAt({day,cloud:today.cloud,rain:today.rain,snow:today.snow,season:now.season,mist:mist.strength})
  visibility(weatherFog,false,today.rain)
  // The low ground the mist found round the camera, else the ground under it.
  const {x,z}=camera.position
  if(mist.base!=null)aerial.base=mist.base
  else if(town?.current(x,z))aerial.base=town.height(x,z)
  Object.assign(aerial.air,{x:a.density*thinner(today.rain,AIR.start)*stretch(weatherFog.far,scene.fog.far),y:AIR.start,z:AIR.scale,w:aerial.base})
  Object.assign(aerial.tone,{x:a.most,y:a.desat,z:AIR.gain,w:a.tint})
},{turn:true})
testApi({aerial})
