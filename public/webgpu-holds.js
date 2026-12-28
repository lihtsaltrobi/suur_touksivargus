// B1982: what three.js's WebGPU side remembers of things that are gone. A game of ten minutes passes through a hundred streets, and each
// left something behind:
// - a program's text is kept for the next thing that shares it, with the pictures and the instanced mesh of the first one that wore it
//   (a page of signs is 4 MB; made ready again, such a dead picture even went to the graphics card anew);
// - every thing's place for a picture listened for the end of that picture, and was held by it: a picture that all wear had thousands of
//   listeners of things long gone, and was asked for each new one whether it had it already;
// - the commands that make a picture's smaller sizes, a recording for each size, stayed with every picture, though most are sent once ever:
//   a third of all the recordings there were.
export function holds(renderer){
  const nodes=renderer._nodes,make=nodes._createNodeBuilderState,places=new WeakMap(),stats={listens:0,sizes:0}
  let told=false
  // The places a picture is in, by weak references: they are told when it ends.
  function placesOf(texture){
    let s=places.get(texture)
    if(!s){
      places.set(texture,s={all:new Set(),sweep:64});stats.listens++
      const {all}=s
      texture.addEventListener('dispose',()=>{for(const r of all){const b=r.deref();if(b){b.generation=null;b.version=0}else all.delete(r)}})
    }
    return s
  }
  // three.js's place for a picture (and for how it is read), with the ears above instead of its own.
  function patch(kind){
    const plain=kind.clone
    Object.defineProperty(kind,'texture',{configurable:true,get(){return this._texture},set(t){
      const was=this._texture;if(was===t)return
      if(was&&!(this.ear&&places.get(was)?.all.delete(this.ear)))was.removeEventListener('dispose',this._onTextureDispose)
      this._texture=t;this.generation=null;this.version=0
      if(!t)return
      const s=placesOf(t);s.all.add(this.ear??=new WeakRef(this))
      if(s.all.size>s.sweep){for(const r of s.all)if(!r.deref())s.all.delete(r);s.sweep=Math.max(64,2*s.all.size)}
    }})
    // Of a program's own there is only the pattern (below): the picture is the one its node has now.
    kind.clone=function(){
      const b=Object.getPrototypeOf(kind).clone.call(this),t=this._texture??this.textureNode?.value??null
      b._texture=null;b.ear=undefined;b._onTextureDispose=none;b.texture=t
      return b
    }
    kind.clone.plain=plain
  }
  const none=()=>{},sizes=renderer.backend?.device?renderer.backend.textureUtils._getPassUtils():null
  if(sizes){
    const smaller=sizes.generateMipmaps,sent=new WeakMap()
    // (One sent again, a page of signs, keeps them from the second time on.)
    sizes.generateMipmaps=function(texture,how,layer=0,encoder=null){
      smaller.call(this,texture,how,layer,encoder)
      let s=sent.get(texture);if(!s)sent.set(texture,s=new Set())
      if(!s.has(layer)){s.add(layer);stats.sizes++;this.get(texture).layers[layer]=undefined}
    }
  }
  nodes._createNodeBuilderState=function(b){
    const state=make.call(this,b)
    if(state.computeShader)return state // its places are used themselves
    for(const {bindings} of state.bindings){
      if(bindings[0]?.groupNode.shared===true)continue
      for(const q of bindings)if(q.isSampler&&q.textureNode){
        if(!told){told=true;let kind=q;while(!Object.hasOwn(kind,'texture')&&kind)kind=Object.getPrototypeOf(kind);patch(kind)}
        q.texture=null
      }
    }
    return state
  }
  return stats
}
