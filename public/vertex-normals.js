import * as T from './vendor/three.module.min.js'
import {normalsOf} from './vertex-normals-rules.js'

// The same for a geometry (vertex-normals-rules.js).
export function* vertexNormals(geo){
  const p=geo.attributes.position.array,n=new Float32Array(p.length)
  geo.setAttribute('normal',new T.BufferAttribute(n,3))
  yield* normalsOf(p,geo.index?.array,n)
}
