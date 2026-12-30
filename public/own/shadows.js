// own/shadows.js (B2297, docs/own-renderer.md): the sun's maps for our own renderer: what webgpu-shadows.js is for three.js's. csm.js decides what goes into which map
// and when; it is handed the same three things: draw(lights, root, camera), layer (the kept picture of what stands still, laid under what moves) and tell() (the
// numbers of the maps, as the programs read them). The texts that read the maps are the same as there (shadowWgsl).
import * as T from '../vendor/three.core.min.js'
import {shadowWgsl,wholeDepth} from '../webgpu-shadows.js'

export function sunShadows(renderer,parts){
  const sun=parts[0].light,n=parts.length,{device}=renderer.backend,{store}=renderer
  const uniforms={csmMatrix:{value:parts.map(()=>new T.Matrix4())},csmSet:{value:parts.map(()=>new T.Vector4())},csmWay:{value:new T.Vector3(0,1,0)}}
  // What is drawn stands in this scene for as long as it is drawn. It has no lights and no fog.
  const stage=new T.Scene();stage.matrixWorldAutoUpdate=false;stage.isShadowStage=true
  const own=stage.children,known=new Set(parts.map(p=>p.light))
  parts.forEach(({light},i)=>{
    const {shadow}=light,size=shadow.mapSize
    // Only its depth is read, so it has no colour at all.
    const map=new T.RenderTarget(size.x,size.y,{count:0,generateMipmaps:false}),depth=new T.DepthTexture(size.x,size.y)
    depth.compareFunction=T.LessEqualCompare;depth.minFilter=depth.magFilter=T.LinearFilter;depth.name='Varju sügavus '+i
    map.depthTexture=depth;shadow.map=map;uniforms['csmMap'+i]={value:depth}
    shadow.camera.coordinateSystem=renderer.coordinateSystem;shadow.camera.updateProjectionMatrix()
    const make=shadow.updateMatrices
    shadow.updateMatrices=function(l){make.call(this,l);wholeDepth(this.matrix.elements)}
  })
  let over=false // drawn over what the map holds
  function draw(lights,root){
    if(!renderer.shadowMap.enabled)return
    const target=renderer.getRenderTarget(),auto=renderer.autoClear
    try{
      for(const l of lights){
        if(!known.has(l))continue
        l.shadow.updateMatrices(l);stage.children=root.children;renderer.autoClear=!over
        renderer.setRenderTarget(l.shadow.map);renderer.render(stage,l.shadow.camera);l.shadow.needsUpdate=false
      }
    }finally{stage.children=own;renderer.autoClear=auto;renderer.setRenderTarget(target)}
  }
  let held=null,heldOf=null
  const texture=map=>store.texture(map.depthTexture,'depth').texture
  const copy=(from,to)=>renderer.commands().copyTextureToTexture({texture:from},{texture:to},[from.width,from.height,1])
  const layer={
    ready:map=>!!held&&heldOf===texture(map),
    under(map,fresh,paint){
      const t=texture(map);if(!t)return
      if(fresh){
        if(heldOf!==t){held?.destroy();held=device.createTexture({label:'Varju paigalseisev osa',size:[t.width,t.height,1],format:t.format,usage:3});heldOf=t} // 3: copied from and to
        copy(t,held)
      }else copy(held,t)
      over=true;try{paint()}finally{over=false}
    }
  }
  function tell(){
    parts.forEach(({light:{shadow:s}},i)=>{uniforms.csmMatrix.value[i].copy(s.matrix);uniforms.csmSet.value[i].set(s.normalBias,s.bias,s.radius,s.intensity)})
    uniforms.csmWay.value.subVectors(sun.position,sun.target.position).normalize()
  }
  return {sun,n,uniforms,draw,layer,tell,program:{fragment:shadowWgsl(parts.map(p=>p.spec))}}
}
