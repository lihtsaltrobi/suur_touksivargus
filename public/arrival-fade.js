import {T} from './art.js'

// B1347: objects() admits parked vehicles and crates by distance from the
// player, even when the camera is elsewhere. Keep that same centre here.
// Leave room for offset parts such as flat tyres before the model is dropped.
export function arrivalFade(range,margin){
  const observer=new T.Vector3(0,0,range-margin),variants=new WeakMap()
  function variant(source){
    if(variants.has(source))return variants.get(source)
    const material=source.clone()
    material.onBeforeCompile=s=>{
      s.uniforms.uArrival={value:observer}
      s.vertexShader='uniform vec3 uArrival; varying float vCoverage;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vCoverage=1.-smoothstep(uArrival.z-18.,uArrival.z,distance(modelMatrix[3].xz,uArrival.xy));`)
      s.fragmentShader='varying float vCoverage;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if(vCoverage<1.){
          float noise=fract(52.982 * fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
          if(noise>=vCoverage)discard;
        }`)
    }
    material.customProgramCacheKey=()=>'b1347'
    variants.set(source,material)
    return material
  }
  return {range,follow({x,z}){observer.set(x,z,range-margin)},apply(root){
    root.traverse(o=>{if(o.isMesh)o.material=variant(o.material)})
    return root
  }}
}
