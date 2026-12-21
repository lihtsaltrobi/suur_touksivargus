// B1207, B1208: the sky's light on the city (skylight-rules.js has the rules). view.js calls skylit() every frame
// after the sky's colours are known. The HemisphereLight gets its sky and ground colours from the sky dome and the
// ground, and the fill's strength. On the better tiers a LightProbe of the same sky (nine spherical harmonics, with the
// sunset's side and the houses' band) is the fill instead, and a small environment map of the sky as it is seen
// (PMREMGenerator, cube faces of SIZE px) is scene.environment for the reflections. Both are made again only when the
// sky has changed enough, never more often than REGEN.every real seconds. Their strengths follow every frame through
// LightProbe.intensity and scene.environmentIntensity, which are uniforms. The low tier keeps only the hemisphere light.
// The rooms of the minigames, and a lit room in a house as far as its light reaches, keep the old fill.
import {T} from './art.js'
import {skylight,strength,mirrorStrength,keyOf,needsRegen,tierOf,SWITCH,SIZE,envShader,patchChunks,fakeMirror,wetEnv,lum} from './skylight-rules.js'
import {skyShader} from './sky-rules.js'
import {level} from './quality.js'
import {mirrored} from './car-shine.js'
import {wet} from './wet.js'
import {G,testApi,scene,renderer} from './game.js'
import {isWebGPU} from './renderer-rules.js'
import {variant,compileAs} from './precompile.js'
import {others} from './precompile-rules.js'

// A standard material with the map takes its fill from it instead of the hemisphere, and reflects by its class.
Object.assign(T.ShaderChunk,patchChunks(T.ShaderChunk))

const u={skyZenith:{value:new T.Color()},skyMid:{value:new T.Color()},skyHorizon:{value:new T.Color()},skyGlow:{value:new T.Color()},
  skySun:{value:new T.Vector4(0,1,0,0)},envGain:{value:1},envSat:{value:1},envRoom:{value:0},envBand:{value:new T.Vector2()},
  envGround:{value:new T.Color()},envRoomSky:{value:new T.Color()},envRoomGround:{value:new T.Color()}}
const envScene=new T.Scene()
envScene.add(new T.Mesh(new T.SphereGeometry(10,32,16),new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,depthTest:false,
  toneMapped:false,fog:false,vertexShader:'varying vec3 vWay;\nvoid main() {\n\tvWay = position;\n\tgl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n}',
  fragmentShader:skyShader+'\n'+envShader})))
const probe=new T.LightProbe();probe.name='Taevavalgus'
let pmrem=null,target=null,sky=null,last=null,drawnAt=-Infinity,tier=null,wanted=null,held=0,frameAt=0,forced=null
export const stats={regens:0,ms:0,maxMs:0,tier:'',bytes:0}
// PMREMGenerator makes a new render target on each call. It is made to reuse one, so scene.environment stays the same
// texture and no material sees a change of its map.
function generator(){
  if(pmrem)return pmrem
  pmrem=new T.PMREMGenerator(renderer)
  const allocate=pmrem._allocateTargets
  pmrem._allocateTargets=function(){return target||=allocate.call(this)}
  pmrem.compileCubemapShader()
  return pmrem
}
const setColor=(c,rgb)=>c.setRGB(rgb[0],rgb[1],rgb[2],T.LinearSRGBColorSpace)
function draw(env){
  setColor(u.skyZenith.value,env.zenith);setColor(u.skyMid.value,env.mid);setColor(u.skyHorizon.value,env.horizon);setColor(u.skyGlow.value,env.glow)
  u.skySun.value.fromArray(env.sun);u.envGain.value=env.gain;u.envSat.value=env.sat;u.envRoom.value=env.room;u.envBand.value.fromArray(env.band)
  setColor(u.envGround.value,env.ground);setColor(u.envRoomSky.value,env.roomSky);setColor(u.envRoomGround.value,env.roomGround)
  const t0=performance.now()
  generator().fromScene(envScene,0,.1,100,{size:SIZE})
  const ms=performance.now()-t0
  stats.regens++;stats.ms=+ms.toFixed(2);stats.maxMs=Math.max(stats.maxMs,stats.ms)
  stats.bytes=target?target.width*target.height*8*2:0 // half-float RGBA, and the generator's ping-pong target of the same size
}
// The tier in use: a new one only after it held SWITCH real seconds, as it recompiles the standard materials.
// B1686: and once the programs for it are built. They were made at the loading screen (precompile.js); what came into
// the city since is compiled now, in the background, and the switch waits for it instead of stopping the frame.
let ready=null
function pick(dt){
  // B1673: the WebGL PMREMGenerator cannot draw for a WebGPURenderer; the hemisphere light only until row 4.
  const want=isWebGPU(renderer)?'hemi':forced??tierOf(G.quality??level())
  if(tier===null){tier=want;return}
  if(want===tier){wanted=null;ready=null;return}
  if(want!==wanted){wanted=want;held=0;ready=null}
  held+=dt
  if(held<SWITCH)return
  ready??=forced?()=>true:compileAs(()=>lightAs(want))
  if(ready()){tier=want;wanted=null;last=null;ready=null}
}
// B1686: the scene lit as tier t would light it, for a compile only: the probe in or out, the sky's map as the
// environment or none (made now if this tier never had it: only its size matters to the programs). Returns the undo.
function lightAs(t){
  const ibl=t==='ibl',had=probe.parent===scene,env=scene.environment
  if(ibl&&!target)generator().fromScene(envScene,0,.1,100,{size:SIZE})
  if(ibl!==had){if(ibl)scene.add(probe);else probe.removeFromParent()}
  scene.environment=ibl?target.texture:null
  return ()=>{
    if(had!==(probe.parent===scene)){if(had)scene.add(probe);else probe.removeFromParent()}
    scene.environment=env
  }
}
// The other tier's programs, made at the loading screen.
variant('skylight',()=>tier===null||isWebGPU(renderer)?null:lightAs(others(tier)[0]))
// at: {day, cloud, flash, snow, game, lit, way (clock.js sunWay), sun (hex, the sun's colour)}, hemi the city's
// HemisphereLight.
export function skylit(hemi,at){
  // A lost and restored context lost the map's pixels too.
  if(!sky)renderer.domElement.addEventListener('webglcontextrestored',()=>{last=null})
  sky=hemi
  const now=performance.now()
  pick(frameAt?Math.min(1,(now-frameAt)/1000):0);frameAt=now;stats.tier=tier
  const ibl=tier==='ibl'
  const k=strength(at)
  hemi.intensity=k;probe.intensity=k;scene.environmentIntensity=mirrorStrength(at)
  mirrored.k=wet.mirror.value=fakeMirror(ibl);wet.env.value=wetEnv(at.day)
  // The pause between maps is in real seconds: it bounds the cost, and a frozen or slowed clock still catches up.
  const key=keyOf(at)
  if(needsRegen(last,key,(now-drawnAt)/1000)){
    const s=skylight(at)
    setColor(hemi.color,s.hemi.sky);setColor(hemi.groundColor,s.hemi.ground)
    s.sh.forEach((c,i)=>probe.sh.coefficients[i].fromArray(c))
    if(ibl)draw(s.env)
    last=key;drawnAt=now
  }
  // Adding or taking away the probe and the map recompiles the lit materials, so only on a change of tier.
  if(ibl!==(probe.parent===scene)){if(ibl)scene.add(probe);else probe.removeFromParent()}
  const env=ibl&&target?target.texture:null
  if(scene.environment!==env)scene.environment=env
}
testApi({skylight:{stats,get tier(){return tier},set tier(v){forced=v;tier=v??tier;wanted=null;last=null},
  get key(){return last},get hemi(){return sky&&{sky:sky.color.getHexString(),ground:sky.groundColor.getHexString(),intensity:sky.intensity,lum:lum(sky.color.toArray())}},
  get environment(){return !!scene.environment},get probe(){return probe.parent===scene?{intensity:probe.intensity,sh:probe.sh.coefficients.map(c=>c.toArray().map(v=>+v.toFixed(4)))}:null},regen(){last=null},
  // The time one regeneration takes on the graphics card: drawn once more and waited for with a pixel read.
  timed(){
    if(!target||isWebGPU(renderer))return null
    const gl=renderer.getContext(),px=new Uint8Array(4)
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
    const t0=performance.now();generator().fromScene(envScene,0,.1,100,{size:SIZE});gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
    return +(performance.now()-t0).toFixed(2)
  }}})
