// B1236, B1237, B1238: patches and roofs, asphalt laid in other years, dry and lush grass, no map's repeat in sight,
// no two houses or benches alike (material-variety-rules.js has the numbers). Shader lines only, on top of what the
// shared material already does (snow, grime, lit windows, wet), like wet.js; no textures, meshes or draws of its own.
import {features,vertex,fragmentHead,fragment,mapFragment} from './material-variety-rules.js'

export function varied(material,kind){
  const f=features(kind),before=material.onBeforeCompile,key=material.customProgramCacheKey()
  const v=vertex(kind),head=fragmentHead(kind),body=fragment(kind)
  material.onBeforeCompile=function(s,renderer){
    before.call(this,s,renderer)
    s.vertexShader=v.head+'\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n'+v.body)
    let frag=s.fragmentShader
    // The map's own lookup, in place of three.js's (what other patches added after it stays after it).
    if(f.tiling)frag=frag.replace('#include <map_fragment>',mapFragment)
    // Before wet.js's lines at the same place: the wet darkens and glosses what the variety left.
    s.fragmentShader=head+'\n'+frag.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+body)
  }
  material.customProgramCacheKey=()=>'b1237'+kind+key
  return material
}
