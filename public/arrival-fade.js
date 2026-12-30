import {T} from './art.js'

// B1347: objects() admits parked vehicles and crates by distance from the
// player, even when the camera is elsewhere. Keep that same centre here.
// Leave room for offset parts such as flat tyres before the model is dropped.
export function arrivalFade(range,margin){
  const observer=new T.Vector3(0,0,range-margin),variants=new WeakMap()
  function variant(source){
    if(variants.has(source))return variants.get(source)
    // B1537: on top of what the source does to its shaders (the car glass and lamps, car-shine.js), which clone() drops.
    const material=source.clone(),before=source.onBeforeCompile,key=source.customProgramCacheKey()
    material.onBeforeCompile=(s,renderer)=>{
      before.call(source,s,renderer)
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
    material.customProgramCacheKey=()=>'b1347'+key
    material.like=source.like??source // B2322: how it is drawn until its own program is there (own/frame.js)
    variants.set(source,material)
    return material
  }
  return {range,follow({x,z}){observer.set(x,z,range-margin)},apply(root){
    root.traverse(o=>{if(o.isMesh)o.material=variant(o.material)})
    return root
  }}
}
