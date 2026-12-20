// B1234, B1235: natural wear and worn edges in the shared materials' shaders (wear-rules.js has the numbers). Goes on
// a material that varied() (material-variety.js) already patched, and uses its world place, seed and noise; its lines
// run next to the variety's, before the wet (wet.js). No textures, meshes or draws of its own.
import {vertex,fragmentHead,fragment} from './wear-rules.js'

// 1 on, 0 off: one switch for all of them, so a page can show the same frame with and without the wear.
export const wearOn={value:1}
// surface: wall, oldwall (rows: the strips of the atlas), thing, kit or road (wear-rules.js SURFACES).
export function worn(material,surface,rows=0){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey()
  const v=vertex(surface),head='uniform float uWearOn;'+fragmentHead(surface,rows),body=`if(uWearOn>.5)\n${fragment(surface,rows)}`
  material.onBeforeCompile=function(s,renderer){
    before.call(this,s,renderer)
    s.uniforms.uWearOn=wearOn
    if(v.body)s.vertexShader=v.head+'\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n'+v.body)
    // Declarations only up front: the variety's noise is defined after them (its head went in first).
    s.fragmentShader=head+'\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+body)
  }
  material.customProgramCacheKey=()=>'b1234'+surface+key
  return material
}
