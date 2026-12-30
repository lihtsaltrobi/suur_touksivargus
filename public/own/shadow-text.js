// B1674, B2299: the text of the sun's shadow on WebGPU, as csm.js makes it: the near map with its kept still part and the further maps ahead of the
// camera, all read by the one function of shadow-rules.js. own/shadows.js draws the maps.
import {preprocess,translate} from '../glsl-wgsl.js'
import {nodeGlsl} from '../shadow-rules.js'

export const shadowWgsl=specs=>translate(preprocess(nodeGlsl(specs),{USE_SHADOWMAP:'',SHADOWMAP_TYPE_PCF:'',NUM_DIR_LIGHT_SHADOWS:String(specs.length)}),
  {prefix:'c',globals:{geometryPosition:'vec3',geometryNormal:'vec3',viewMatrix:'mat4',cameraPosition:'vec3'}})
// The camera's own matrix takes the depth to be -1..1, but WebGPU's is 0..1 already: half the range was lost, and what read
// the map by this matrix (ao.js, volfog.js) found every place in the shade. m: Matrix4 elements.
export function wholeDepth(m){for(let i=2;i<16;i+=4)m[i]=2*m[i]-m[i+1];return m}
