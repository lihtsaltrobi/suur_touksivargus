// B1256: volumetric fog (volfog-rules.js). The mist, the rain's and the snow's haze take light:
//  1. the street lamps (night.js) and the cars' headlights (lamps.js) glow in the air round them at night, and by day
//     on tier 0 the sun shines through the mist, or low in the clear air (B1218), in shafts between the houses' shadows
//     (the near shadow map). One pass
//     at half size after the city is drawn, from bloom.js's picture of the city and its depth (as the occlusion, ao.js),
//     a depth-aware blur when the sun's march is on, and bloom.js's last pass adds it in linear light, each full pixel
//     from the four nearest half-size ones of about its own depth;
//  2. the low mist's density (mist.js) is thinned and thickened in patches by a slowly drifting 3D noise, a few lines
//     in the fog chunks every lit, basic and sprite material and the sea share (as the mist and the aerial haze).
// Only when the weather or a low sun calls for it: on a clear day about noon the amounts are 0 and the pass is not drawn. Off indoors and in the minigames (w.game), and from quality tier 2 (quality.js) on.
import {T} from './art.js'
import {drawsFloats} from './renderer-rules.js'
import {CLEAR,planFor,amountsAt,active,least,MAX_LIGHTS,MEDIUM,LAMP,BEAM,PHASE,PATCH,RAYS,pick,drift,ease,patchChunks,patchMist,passGlsl} from './volfog-rules.js'
import {fogLight} from './bloom.js'
import {mist} from './mist.js'
import {aerial} from './aerial.js'
import {sunDisc} from './clock.js'
import {today} from './weather.js'
import {lightNow} from './view.js'
import {level} from './quality.js'
import {uniforms as aoUniforms} from './ao.js'
import {nearLamps} from './night.js'
import {beams} from './lamps.js'
import {stopped} from './light-kit-rules.js'
import {seaMaterial,pondMaterial} from './sea.js'
import {G,onFrame,onSetup,testApi,p,w,renderer,scene,camera,canvas} from './game.js'

// 2: the patches, into the fog chunks after the mist's and the aerial haze's own lines (their vAerialWay).
// Plain objects, shared by reference by every material's copy (as in mist.js).
const patch={value:{x:0,y:1/PATCH.across,z:1/PATCH.up,w:PATCH.reach}},moved={value:{x:0,y:0}}
const fogUniforms={mistPatch:patch,mistDrift:moved}
T.everywhere(({ShaderChunk:C,ShaderLib,UniformsLib})=>{
  C.fog_pars_fragment+=patchChunks.parsFragment
  C.fog_fragment=patchMist(C.fog_fragment)
  for(const s of Object.values(ShaderLib))if(s.uniforms.fogColor)Object.assign(s.uniforms,fogUniforms)
  Object.assign(UniformsLib.fog,fogUniforms)
})
for(const m of [seaMaterial,pondMaterial])Object.assign(m.uniforms,fogUniforms)

const able=()=>drawsFloats(renderer)
export const volfog={on:true,tier:0,want:null,now:{halos:0,rays:0,density:0,patches:0,clear:0},drift:[0,0],lights:0,drawn:false,ms:0,view:false}
const lamp=new T.Color(0xffc37a),c=new T.Color()
const N=MAX_LIGHTS,at=[],way=[],side=[],colour=[]
for(let i=0;i<N;i++){at.push(new T.Vector4());way.push(new T.Vector4());side.push(new T.Vector4(0,0,0,9));colour.push(new T.Vector4())}
const even=new T.Vector3()
let count=0,sun=null

// 1: this frame's amounts and lights, after the lamps (night.js 504, lamps.js 505), the mist (524) and the haze (598).
onFrame(612,dt=>{
  const tier=volfog.tier=G.quality??level(),plan=planFor(tier)
  const indoors=!volfog.on||!!w?.game||p?.room!=='city'||lightNow.room||!able()
  const want=volfog.want=amountsAt({mist:mist.strength,rain:today.rain,snow:today.snow,cloud:today.cloud,day:lightNow.sky,indoors,tier,up:sunDisc(G.minutes).y})
  const n=volfog.now
  // Off at once when the city is left, eased in and with the weather otherwise.
  for(const k of ['halos','rays','density','patches','clear'])n[k]=indoors||!plan?0:ease(n[k],want[k],dt,1.5)
  volfog.drift=drift(volfog.drift,dt,G.wind??0)
  patch.value.x=n.patches>least.light?n.patches*PATCH.depth:0
  Object.assign(moved.value,{x:volfog.drift[0],y:volfog.drift[1]})
  count=0
  if(!plan||n.density<=least.density||n.halos<=least.light)return
  // The nearest lit street lamps and the cars with their headlights on, each fading out before it drops from the list.
  for(const l of pick(nearLamps,plan.lamps,LAMP.reach)){
    at[count].set(l.x,l.y,l.z,1/LAMP.range);way[count].set(0,-1,0,LAMP.edge);side[count].set(0,0,0,9)
    c.copy(lamp).multiplyScalar(l.level*l.w*LAMP.power*n.halos);colour[count++].set(c.r,c.g,c.b,LAMP.spill)
  }
  for(const b of pick(beams,plan.cars,BEAM.reach)){
    const y=b.dy-BEAM.droop,k=1/Math.hypot(b.dx,y,b.dz)
    at[count].set(b.x,b.y,b.z,1/(BEAM.range*b.free+stopped(BEAM.range,b.far)*(1-b.free)));way[count].set(b.dx*k,y*k,b.dz*k,BEAM.edge);side[count].set(b.sx,b.sy,b.sz,b.cut)
    c.copy(b.colour).multiplyScalar(b.level*b.w*BEAM.power*n.halos*(b.sx||b.sz?1:BEAM.single));colour[count++].set(c.r,c.g,c.b,BEAM.spill)
  }
})
export const wanted=()=>volfog.on&&!G.deep&&able()&&!!planFor(volfog.tier)&&active({density:volfog.now.density,halos:count?volfog.now.halos:0,rays:volfog.now.rays})

const vertexShader='varying vec2 vUv;\nvoid main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false})
const shared={depthMap:{value:null},clip:{value:new T.Vector2()}}
const programs={}
const program=plan=>programs[plan.steps+'/'+plan.taps]||=pass(passGlsl({lights:N,taps:plan.taps,steps:plan.steps}),{...shared,
  full:{value:new T.Vector2()},proj:{value:new T.Vector4()},camWorld:{value:camera.matrixWorld},
  lightAt:{value:at},lightWay:{value:way},lightSide:{value:side},lightColor:{value:colour},lightCount:{value:0},
  medium:{value:new T.Vector4()},sunPatch:{value:new T.Vector4()},sunDrift:{value:new T.Vector2()},
  shadowMatrix:{value:new T.Matrix4()},sunShadow:{value:null},sunWay:{value:new T.Vector3(0,1,0)},sunColor:{value:new T.Vector3()},rayLow:{value:new T.Vector2(0,1)},
  shadowBias:{value:0},rayLength:{value:MEDIUM.march},lamp_g:{value:PHASE.lamp},sun_g:{value:PHASE.sun}})
// The blur: 4×4 (the march's pattern), only over neighbours at about the same distance.
const blur=pass(`uniform sampler2D volMap;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(volMap,0)-1;
  vec4 c=texelFetch(volMap,p,0);vec3 sum=vec3(0.);float wsum=0.;
  for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){
    vec4 s=texelFetch(volMap,clamp(p+ivec2(x,y),ivec2(0),m),0);
    float k=max(0.,1.-abs(s.w-c.w)/(.06*c.w+.4));sum+=s.rgb*k;wsum+=k;
  }
  gl_FragColor=vec4(sum/max(wsum,1e-4),c.w);
}`,{volMap:{value:null}})

const uniforms=fogLight.uniforms

const tri=new T.BufferGeometry()
tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
const quad=new T.Mesh(tri,blur);quad.frustumCulled=false
const flat=new T.Scene();flat.add(quad)
const lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
let raw=null,soft=null
const target=(w,h)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false})
function release(){raw?.dispose();soft?.dispose();raw=soft=null}
function run(material,to){quad.material=material;renderer.setRenderTarget(to);renderer.render(flat,lens)}
// The city's sun (view.js lights()), found once among the scene's children as ao.js does.
function sunNow(){
  if(sun?.parent!==scene)sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)||null
  return sun
}
// B1982: the passes it may draw on this tier, with the sun's shafts and without (bloom.js makes them ahead).
const passes=()=>{const plan=volfog.on&&able()&&planFor(volfog.tier);return plan?[program(plan),program({...plan,steps:0}),blur]:[]}
// The light in the air for the city just drawn into `city` (with its depth texture) at this size. bloom.js calls it
// after the occlusion and before its own passes; false when there is none (the last pass then skips it). volfog.view
// shows the light alone, for checking it: grey for none, four times its size.
export function scatter(city,width,height){
  const plan=planFor(volfog.tier),n=volfog.now
  volfog.drawn=false
  if(!plan||!city?.depthTexture||!wanted()){uniforms.volOn.value=0;if(raw)release();return false}
  const t0=performance.now()
  const hw=Math.max(1,Math.ceil(width/2)),hh=Math.max(1,Math.ceil(height/2))
  if(!raw||raw.width!==hw||raw.height!==hh){release();raw=target(hw,hh);soft=target(hw,hh)}
  // The sun's shafts need its shadow map as the city was just drawn with it (a depth texture compared on sampling).
  const s=sunNow(),up=!!s&&s.visible&&s.intensity>0&&n.rays>least.light&&plan.steps>0
  const map=up&&s.castShadow&&renderer.shadowMap.enabled?s.shadow.map?.depthTexture:null,lit=!!map&&map.compareFunction!=null
  // Without them the program has no shadow sampler at all (an unset one would not match its texture).
  const m=program(lit?plan:{...plan,steps:0}),u=m.uniforms,e=camera.projectionMatrix.elements
  shared.depthMap.value=city.depthTexture;shared.clip.value.set(camera.near,camera.far)
  // The last pass reads the same depth through ao.js's uniforms, also when the occlusion is off.
  aoUniforms.depthMap.value=city.depthTexture;aoUniforms.clip.value.set(camera.near,camera.far)
  u.full.value.set(width,height);u.proj.value.set(e[0],e[5],e[8],e[9])
  u.lightCount.value=count;volfog.lights=count
  u.medium.value.set(n.density,lit?n.rays*RAYS.gain:0,MEDIUM.sky,0)
  if(lit){
    u.sunPatch.value.set(patch.value.x,patch.value.y,patch.value.z,0);u.sunDrift.value.set(moved.value.x,moved.value.y)
    u.sunWay.value.subVectors(s.position,s.target.position).normalize()
    c.copy(s.color);const y=.2126*c.r+.7152*c.g+.0722*c.b
    u.sunColor.value.set(c.r,c.g,c.b).lerp(even.setScalar(y),RAYS.white).multiplyScalar(s.intensity)
    u.sunShadow.value=map;u.shadowMatrix.value.copy(s.shadow.matrix);u.shadowBias.value=s.shadow.bias
    u.rayLow.value.set(mist.base??aerial.base,RAYS.height+(CLEAR.height-RAYS.height)*n.clear)
  }
  run(m,raw)
  let out=raw
  if(lit){blur.uniforms.volMap.value=raw.texture;run(blur,soft);out=soft}
  uniforms.volMap.value=out.texture;uniforms.volSize.value.set(hw,hh);uniforms.volOn.value=volfog.view?2:1
  volfog.drawn=true;volfog.ms=performance.now()-t0
  return true
}
Object.assign(fogLight,{wanted,scatter,passes})
onSetup(()=>{canvas?.addEventListener('webglcontextrestored',()=>{raw=soft=null})})
testApi({volfog:{state:volfog,wanted,get targets(){return raw?[[raw.width,raw.height]]:[]},get count(){return count},
  get lights(){return Array.from({length:count},(_,i)=>({at:at[i].toArray(),way:way[i].toArray(),side:side[i].toArray(),colour:colour[i].toArray()}))}}})
