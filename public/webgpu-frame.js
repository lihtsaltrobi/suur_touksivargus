// webgpu-frame.js (B2297, docs/tuum.md): the passes of a picture as this game draws them, without what three.js does round each. For a map of the sun it found
// its context, its lists and its lights anew, sorted what needs no order, reckoned the same view and asked for a background there is none of: 0.2 ms
// a map on the Xbox, for some 14 things in it. The first drawing into a map goes three.js's way and shows what a pass into it takes; from then on it is only opened,
// filled (draw-list.js finds what casts, webgpu-bundles.js shadows() draws it) and closed. Whatever is not as it was goes three.js's way again.
export function frames(renderer){
  const {backend,info}=renderer,full=renderer._renderScene,known=new WeakMap(),stats={on:true,quick:0,full:0}
  if(typeof full!=='function'||typeof renderer._projectObject!=='function')return stats
  // What is found, as three.js's list has it, but in one and written over.
  const items=[],list={opaque:items,n:0,push(object,geometry,material,groupOrder,z,group,clippingContext){
    const i=spare[this.n]??={id:0,object:null,geometry:null,material:null,groupOrder:0,renderOrder:0,z:0,group:null,clippingContext:null}
    i.id=object.id;i.object=object;i.geometry=geometry;i.material=material;i.groupOrder=groupOrder;i.renderOrder=object.renderOrder;i.z=z;i.group=group;i.clippingContext=clippingContext
    items[this.n++]=i
  }},spare=[]
  let held=0
  const same=(e,to)=>e!==undefined&&e.to===to&&e.mrt===renderer._mrt&&e.width===to.width&&e.height===to.height&&e.texture===to.texture&&e.depth===to.depthTexture&&e.textures===renderer._textures.get(to).textures&&e.at.equals(to.viewport)
    &&!to.scissorTest&&!backend.trackTimestamp&&!renderer._isDeviceLost&&renderer._activeCubeFace===0&&renderer._activeMipmapLevel===0
  renderer._renderScene=function(scene,camera,...more){
    const to=this._renderTarget
    if(!stats.on||!renderer.tuum||!scene.isShadowStage||!to||camera.isArrayCamera||camera.coordinateSystem!==this.coordinateSystem)return full.call(this,scene,camera,...more)
    const e=known.get(camera)
    if(!same(e,to)){
      const clears=this.autoClear,ctx=full.call(this,scene,camera,...more);stats.full++
      // (Only a drawing that began with an empty map has told what empties it.)
      if(clears&&ctx&&!ctx.scissor&&!ctx.occlusionQueryCount)known.set(camera,{ctx,to,mrt:this._mrt,width:to.width,height:to.height,texture:to.texture,depth:to.depthTexture,textures:ctx.textures,at:to.viewport.clone(),lights:this._renderLists.get(scene,camera).lightsNode})
      else known.delete(camera)
      return ctx
    }
    const {ctx,lights}=e,{nodeFrame}=this._nodes,id=nodeFrame.renderId,outer=this._currentRenderContext,by=this._currentRenderObjectFunction
    info.calls++;info.render.calls++;info.render.frameCalls++;nodeFrame.renderId=info.calls
    this._currentRenderContext=ctx;this._currentRenderObjectFunction=this._renderObjectFunction||this.renderObject
    if(camera.parent===null&&camera.matrixWorldAutoUpdate)camera.updateMatrixWorld()
    ctx.clearColor=ctx.clearDepth=ctx.clearStencil=this.autoClear;ctx.camera=camera
    const {opaque}=list;list.n=0
    try{
      this._projectObject(scene,camera,0,list,ctx.clippingContext)
      opaque.length=list.n
      backend.beginRender(ctx)
      if(opaque.length)this._renderObjects(opaque,camera,scene,lights)
      backend.finishRender(ctx)
    }finally{
      // (Nothing is held on to that has been taken down.)
      for(let i=list.n;i<held;i++){const q=spare[i];q.object=q.geometry=q.material=q.group=q.clippingContext=null}
      held=list.n;nodeFrame.renderId=id;this._currentRenderContext=outer;this._currentRenderObjectFunction=by
    }
    stats.quick++
    return ctx
  }
  return stats
}
