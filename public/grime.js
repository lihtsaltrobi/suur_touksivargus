// B1243: the grime band at the foot of walls and street things, in the shared materials' shaders (grime-rules.js has
// the numbers). Each vertex, or each instance of a batched thing, carries grime=(the world height of the ground it
// stands on, its strength); the band darkens vertical faces from there up, its top edge wandering with a world-placed
// noise. Meshes without the attribute get strength 0 and stay as they were. No textures, meshes or draws of its own.
import {glsl,SNOW} from './grime-rules.js'
import {now} from './season.js'
import {CREASE} from './contact-rules.js'

// 1 in winter (as winter.js cover.snow): a drift of snow over the lowest part of the band.
export const snow={value:now.season==='winter'?1:0}
// B1284: the tight crease of ambient occlusion right where a wall or a street thing meets the ground, under the band;
// 0 on the low setting and when the contact shadows are switched off (contact.js).
export const creaseOn={value:1}
const f=v=>(+v).toFixed(3)
// On top of what the material's shader already does (lit windows, snow on roofs), like arrival-fade.js.
export function grimy(material){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.onBeforeCompile=function(s,renderer){
    before.call(this,s,renderer)
    s.uniforms.uGrimeSnow=snow;s.uniforms.uCrease=creaseOn
    s.vertexShader='attribute vec2 grime;varying vec4 vGrime;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      #ifdef USE_INSTANCING
      vec4 grimeAt=modelMatrix*instanceMatrix*vec4(transformed,1.);vec3 grimeUp=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;
      #else
      vec4 grimeAt=modelMatrix*vec4(transformed,1.);vec3 grimeUp=mat3(modelMatrix)*objectNormal;
      #endif
      // Only faces that stand upright: a step's top or a roof keeps its colour.
      vGrime=vec4(grimeAt.xz,grimeAt.y-grime.x,grime.y*(1.-smoothstep(.45,.8,abs(grimeUp.y)/max(length(grimeUp),1e-4))));`)
    s.fragmentShader='uniform float uGrimeSnow;uniform float uCrease;varying vec4 vGrime;\n'+glsl+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float grimeSnow=0.; // how much of the wall that snow hides, for its relief (relief-rules.js)
      {
        // The edge's fine wiggle fades out where a pixel covers more than a few centimetres, so it never sparkles far off.
        vec2 q=vGrime.xy;float px=length(fwidth(q));
        if(vGrime.w>.001){
          float n=.7*grimeNoise(q*.9)+.3*mix(grimeNoise(q*3.7+17.),.5,smoothstep(.04,.16,px));
          float grimeAt=grimeFade(vGrime.z,vGrime.w,n);
          diffuseColor.rgb*=mix(vec3(1.),grimeTint,grimeAt);
          // B1284: the crease, a little less where the band is already dark, so the two do not double.
          diffuseColor.rgb*=1.-uCrease*${f(CREASE.dark)}*(1.-.5*grimeAt)*clamp(vGrime.w*5.,0.,1.)*(1.-smoothstep(0.,${f(CREASE.wall)},vGrime.z));
          float drift=${f(SNOW.low)}+${f(SNOW.span)}*grimeNoise(q*1.3+5.);
          grimeSnow=uGrimeSnow*(1.-smoothstep(drift-.08,drift,vGrime.z));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.84,.90),${f(SNOW.cover)}*grimeSnow);
        }
      }`)
  }
  material.customProgramCacheKey=()=>'b1243'+key
  return material
}
