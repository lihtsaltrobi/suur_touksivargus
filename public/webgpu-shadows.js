// B1674: the sun's shadow under WebGPU, as csm.js makes it: the near map with its kept still part and the further maps
// ahead of the camera, all read by the one function of shadow-rules.js. Loaded by webgpu-patch.js only.
//
// three.js's own nodes would draw the whole scene into one map every frame and know nothing of cascades. Here csm.js decides
// what goes into which map and when, for both renderers. It is handed:
// - draw(lights, root, camera): the maps of these lights drawn from root's children;
// - layer: kept-depth.js's two calls, the kept picture being a texture of ours that is copied over;
// - tell(): the numbers of the maps, as the pictures' programs read them.
import * as T from './vendor/three.module.min.js'
import {preprocess,translate} from './glsl-wgsl.js'
import {nodeGlsl} from './shadow-rules.js'

export const shadowWgsl=specs=>translate(preprocess(nodeGlsl(specs),{USE_SHADOWMAP:'',SHADOWMAP_TYPE_PCF:'',NUM_DIR_LIGHT_SHADOWS:String(specs.length)}),
  {prefix:'c',globals:{geometryPosition:'vec3',geometryNormal:'vec3',viewMatrix:'mat4',cameraPosition:'vec3'}})
// three.js's shadow matrix takes the depth to be -1..1, but WebGPU's is 0..1 already: half the range was lost, and what read
// the map by this matrix (ao.js, volfog.js) found every place in the shade. m: Matrix4 elements.
export function wholeDepth(m){for(let i=2;i<16;i+=4)m[i]=2*m[i]-m[i+1];return m}

// parts: [{light, spec}], the sun first.
export function sunShadows(W,renderer,parts){
  const sun=parts[0].light,n=parts.length
  const uniforms={csmMatrix:{value:parts.map(()=>new T.Matrix4())},csmSet:{value:parts.map(()=>new T.Vector4())},csmWay:{value:new T.Vector3(0,1,0)}}
  // What is drawn stands in this scene for as long as it is drawn. It has no lights and no fog.
  const stage=new T.Scene();stage.matrixWorldAutoUpdate=false;stage.isShadowStage=true
  const own=stage.children,nodes=new Map()
  let over=false // drawn over what the map holds
  parts.forEach(({light,spec},i)=>{
    const shadow=light.shadow,size=shadow.mapSize
    // The colour is never read: one byte a texel, the least there is.
    const map=new T.RenderTarget(size.x,size.y,{format:T.RedFormat,generateMipmaps:false}),depth=new T.DepthTexture(size.x,size.y)
    depth.compareFunction=T.LessEqualCompare;depth.minFilter=depth.magFilter=T.LinearFilter;depth.name='Varju sügavus '+i
    map.texture.name='Varjukaart '+i;map.depthTexture=depth;shadow.map=map
    uniforms['csmMap'+i]={value:depth}
    shadow.camera.coordinateSystem=renderer.coordinateSystem;shadow.camera.updateProjectionMatrix()
    const make=shadow.updateMatrices
    shadow.updateMatrices=function(l){make.call(this,l);wholeDepth(this.matrix.elements)}
    // One stand-in material for all the maps (three.js keeps one a light), so they share their programs.
    const node=new W.ShadowNode(sun,shadow);node.shadowMap=map
    node.renderShadow=({renderer:r,scene})=>{
      shadow.updateMatrices(light)
      if(over)r.autoClear=false
      r.render(scene,shadow.camera)
    }
    nodes.set(light,node)
  })
  function draw(lights,root,camera){
    if(!renderer.shadowMap.enabled)return
    for(const l of lights){
      const node=nodes.get(l);if(!node)continue
      stage.children=root.children
      try{node.updateShadow({renderer,scene:stage,camera})}finally{stage.children=own}
      l.shadow.needsUpdate=false
    }
  }
  // The kept picture of the near map's still things.
  const device=renderer.backend.device
  let store=null,storeOf=null
  const texture=map=>renderer.backend.get(map.depthTexture).texture
  function copy(from,to){
    const e=device.createCommandEncoder({label:'kept shadows'})
    e.copyTextureToTexture({texture:from},{texture:to},[from.width,from.height,1]);device.queue.submit([e.finish()])
  }
  const layer={
    ready:map=>!!store&&storeOf===texture(map),
    under(map,fresh,paint){
      const t=texture(map)
      if(!t)return
      if(fresh){
        if(storeOf!==t){store?.destroy();store=device.createTexture({label:'Varju paigalseisev osa',size:[t.width,t.height,1],format:t.format,usage:3});storeOf=t} // 3: copied from and to
        copy(t,store)
      }else copy(store,t)
      over=true;try{paint()}finally{over=false}
    }
  }
  function tell(){
    parts.forEach(({light:{shadow:s}},i)=>{uniforms.csmMatrix.value[i].copy(s.matrix);uniforms.csmSet.value[i].set(s.normalBias,s.bias,s.radius,s.intensity)})
    uniforms.csmWay.value.subVectors(sun.position,sun.target.position).normalize()
  }
  return {sun,n,uniforms,draw,layer,tell,program:{fragment:shadowWgsl(parts.map(p=>p.spec))}}
}
