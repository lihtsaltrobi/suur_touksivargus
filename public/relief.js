// B1229, B1230, B1227: the walls' relief in the shared materials' shaders (relief-rules.js has the numbers). Goes on a
// material that worn() (wear.js) already patched. One 128² map for all of them, no meshes or draws.
import {T} from './art.js'
import {GRAIN,fragmentHead,fragment,bake} from './relief-rules.js'

const map=new T.DataTexture(bake(),GRAIN.size,GRAIN.size,T.RGBAFormat)
map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true
const grain={value:map}

// 1 on, 0 off: facade-kits.js kitView sets it from the quality tier every frame.
export const reliefOn={value:1}
// list: the relief of each strip of the material's atlas (relief-rules.js FACADE, OLD_TOWN), rows strips.
export function relieved(material,list,rows){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey(),head=fragmentHead(list,rows),body=fragment(rows)
  material.onBeforeCompile=function(s,renderer){
    before.call(this,s,renderer)
    s.uniforms.uRelief=reliefOn;s.uniforms.uGrain=grain
    s.fragmentShader=head+'\n'+s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+body)
  }
  material.customProgramCacheKey=()=>'b1229'+key
  material.defines={...material.defines,NO_WALL_LIGHT:''} // B1204: the walls give that light (wall-light.js), they do not take it
  return material
}
