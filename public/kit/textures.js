// Pictures for the card (B2299): what the game says of a picture; own/store.js and the old WebGL renderer put it on the card.
// The fields and their meaning are three.js's (r182), so both can read them.
import {EventDispatcher} from './events.js'
import {MathUtils,Matrix3,Vector2,Vector4} from './math.js'
import {ClampToEdgeWrapping,DepthFormat,DepthStencilFormat,LinearFilter,LinearMipmapLinearFilter,MirroredRepeatWrapping,NearestFilter,NoColorSpace,RepeatWrapping,RGBAFormat,UVMapping,UnsignedByteType,UnsignedIntType} from './constants.js'

let sources=0,textures=0
// How large a picture is, asked before it is there, is twice undefined; that must never be written into a Vector3: from then on V8 would make an object of every
// number put into any Vector3 of the game (B1982).
const size={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;return this}}
const fixed=(o,id)=>Object.defineProperty(o,'id',{value:id})

// The picture itself, which several textures may share (a clone shows the same one with its own repeat).
export class Source{
  constructor(data=null){
    this.isSource=true
    fixed(this,sources++)
    this.uuid=MathUtils.generateUUID()
    this.data=data
    this.dataReady=true
    this.version=0
  }
  getSize(to){
    const d=this.data
    if(typeof HTMLVideoElement!=='undefined'&&d instanceof HTMLVideoElement)to.set(d.videoWidth,d.videoHeight,0)
    else if(typeof VideoFrame!=='undefined'&&d instanceof VideoFrame)to.set(d.displayWidth,d.displayHeight,0)
    else if(d!==null)to.set(d.width,d.height,d.depth||0)
    else to.set(0,0,0)
    return to
  }
  set needsUpdate(yes){if(yes===true)this.version++}
}

export class Texture extends EventDispatcher{
  constructor(image=Texture.DEFAULT_IMAGE,mapping=Texture.DEFAULT_MAPPING,wrapS=ClampToEdgeWrapping,wrapT=ClampToEdgeWrapping,magFilter=LinearFilter,minFilter=LinearMipmapLinearFilter,
    format=RGBAFormat,type=UnsignedByteType,anisotropy=Texture.DEFAULT_ANISOTROPY,colorSpace=NoColorSpace){
    super()
    this.isTexture=true
    fixed(this,textures++)
    this.uuid=MathUtils.generateUUID()
    this.name=''
    this.source=new Source(image)
    this.mipmaps=[]
    this.mapping=mapping
    this.channel=0
    this.wrapS=wrapS
    this.wrapT=wrapT
    this.magFilter=magFilter
    this.minFilter=minFilter
    this.anisotropy=anisotropy
    this.format=format
    this.internalFormat=null
    this.type=type
    this.offset=new Vector2(0,0)
    this.repeat=new Vector2(1,1)
    this.center=new Vector2(0,0)
    this.rotation=0
    this.matrixAutoUpdate=true
    this.matrix=new Matrix3()
    this.generateMipmaps=true
    this.premultiplyAlpha=false
    this.flipY=true
    this.unpackAlignment=4
    this.colorSpace=colorSpace
    this.userData={}
    this.updateRanges=[]
    this.version=0
    this.onUpdate=null
    this.renderTarget=null
    this.isRenderTargetTexture=false
    this.isArrayTexture=!!(image&&image.depth&&image.depth>1)
    this.pmremVersion=0
  }
  get width(){return this.source.getSize(size).x}
  get height(){return this.source.getSize(size).y}
  get depth(){return this.source.getSize(size).z}
  get image(){return this.source.data}
  set image(v){this.source.data=v===undefined?null:v}
  updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}
  addUpdateRange(start,count){this.updateRanges.push({start,count})}
  clearUpdateRanges(){this.updateRanges.length=0}
  clone(){return new this.constructor().copy(this)}
  copy(o){
    this.name=o.name
    this.source=o.source
    this.mipmaps=o.mipmaps.slice(0)
    this.mapping=o.mapping
    this.channel=o.channel
    this.wrapS=o.wrapS
    this.wrapT=o.wrapT
    this.magFilter=o.magFilter
    this.minFilter=o.minFilter
    this.anisotropy=o.anisotropy
    this.format=o.format
    this.internalFormat=o.internalFormat
    this.type=o.type
    this.offset.copy(o.offset)
    this.repeat.copy(o.repeat)
    this.center.copy(o.center)
    this.rotation=o.rotation
    this.matrixAutoUpdate=o.matrixAutoUpdate
    this.matrix.copy(o.matrix)
    this.generateMipmaps=o.generateMipmaps
    this.premultiplyAlpha=o.premultiplyAlpha
    this.flipY=o.flipY
    this.unpackAlignment=o.unpackAlignment
    this.colorSpace=o.colorSpace
    this.renderTarget=o.renderTarget
    this.isRenderTargetTexture=o.isRenderTargetTexture
    this.isArrayTexture=o.isArrayTexture
    this.userData=JSON.parse(JSON.stringify(o.userData))
    this.needsUpdate=true
    return this
  }
  setValues(values){
    for(const name in values){
      const v=values[name],old=this[name]
      if(v===undefined||old===undefined){console.warn(`Texture.setValues(): '${name}' ${v===undefined?'has no value':'does not exist'}.`);continue}
      if(old&&v&&(old.isVector2&&v.isVector2||old.isMatrix3&&v.isMatrix3))old.copy(v)
      else this[name]=v
    }
  }
  dispose(){this.dispatchEvent({type:'dispose'})}
  // where a point of the picture lands once moved, repeated and turned
  transformUv(uv){
    if(this.mapping!==UVMapping)return uv
    uv.applyMatrix3(this.matrix)
    uv.x=wrapped(uv.x,this.wrapS)
    uv.y=wrapped(uv.y,this.wrapT)
    if(this.flipY)uv.y=1-uv.y
    return uv
  }
  set needsUpdate(yes){if(yes===true){this.version++;this.source.needsUpdate=true}}
  set needsPMREMUpdate(yes){if(yes===true)this.pmremVersion++}
}
Texture.DEFAULT_IMAGE=null
Texture.DEFAULT_MAPPING=UVMapping
Texture.DEFAULT_ANISOTROPY=1
const wrapped=(v,how)=>{
  if(v>=0&&v<=1)return v
  if(how===RepeatWrapping)return v-Math.floor(v)
  if(how===ClampToEdgeWrapping)return v<0?0:1
  if(how===MirroredRepeatWrapping)return Math.abs(Math.floor(v)%2)===1?Math.ceil(v)-v:v-Math.floor(v)
  return v
}

export class DataTexture extends Texture{
  constructor(data=null,width=1,height=1,format,type,mapping,wrapS,wrapT,magFilter=NearestFilter,minFilter=NearestFilter,anisotropy,colorSpace){
    super(null,mapping,wrapS,wrapT,magFilter,minFilter,format,type,anisotropy,colorSpace)
    this.isDataTexture=true
    this.image={data,width,height}
    this.generateMipmaps=false
    this.flipY=false
    this.unpackAlignment=1
  }
}

export class CanvasTexture extends Texture{
  constructor(canvas,mapping,wrapS,wrapT,magFilter,minFilter,format,type,anisotropy){
    super(canvas,mapping,wrapS,wrapT,magFilter,minFilter,format,type,anisotropy)
    this.isCanvasTexture=true
    this.needsUpdate=true
  }
}

export class DepthTexture extends Texture{
  constructor(width,height,type=UnsignedIntType,mapping,wrapS,wrapT,magFilter=NearestFilter,minFilter=NearestFilter,anisotropy,format=DepthFormat,depth=1){
    if(format!==DepthFormat&&format!==DepthStencilFormat)throw new Error('DepthTexture: the format must be DepthFormat or DepthStencilFormat')
    super({width,height,depth},mapping,wrapS,wrapT,magFilter,minFilter,format,type,anisotropy)
    this.isDepthTexture=true
    this.flipY=false
    this.generateMipmaps=false
    this.compareFunction=null
  }
  copy(o){
    super.copy(o)
    this.source=new Source(Object.assign({},o.image))
    this.compareFunction=o.compareFunction
    return this
  }
}

// A picture the card draws into.
const targetDefaults={generateMipmaps:false,internalFormat:null,minFilter:LinearFilter,depthBuffer:true,stencilBuffer:false,resolveDepthBuffer:true,resolveStencilBuffer:true,depthTexture:null,samples:0,count:1,depth:1,multiview:false}
const handed=['mapping','wrapS','wrapT','wrapR','magFilter','minFilter','format','type','anisotropy','colorSpace','flipY','generateMipmaps','internalFormat']
export class RenderTarget extends EventDispatcher{
  constructor(width=1,height=1,options={}){
    super()
    options=Object.assign({},targetDefaults,options)
    this.isRenderTarget=true
    this.width=width
    this.height=height
    this.depth=options.depth
    this.scissor=new Vector4(0,0,width,height)
    this.scissorTest=false
    this.viewport=new Vector4(0,0,width,height)
    const first=new Texture({width,height,depth:options.depth})
    this.textures=[]
    for(let i=0;i<options.count;i++){
      const t=first.clone()
      t.isRenderTargetTexture=true
      t.renderTarget=this
      this.textures[i]=t
    }
    this._setTextureOptions(options)
    this.depthBuffer=options.depthBuffer
    this.stencilBuffer=options.stencilBuffer
    this.resolveDepthBuffer=options.resolveDepthBuffer
    this.resolveStencilBuffer=options.resolveStencilBuffer
    this._depthTexture=null
    this.depthTexture=options.depthTexture
    this.samples=options.samples
    this.multiview=options.multiview
  }
  _setTextureOptions(options={}){
    const values={minFilter:LinearFilter,generateMipmaps:false,flipY:false,internalFormat:null}
    for(const n of handed)if(options[n]!==undefined)values[n]=options[n]
    for(const t of this.textures)t.setValues(values)
  }
  get texture(){return this.textures[0]}
  set texture(t){this.textures[0]=t}
  get depthTexture(){return this._depthTexture}
  set depthTexture(t){
    if(this._depthTexture!==null)this._depthTexture.renderTarget=null
    if(t!==null)t.renderTarget=this
    this._depthTexture=t
  }
  setSize(width,height,depth=1){
    if(this.width!==width||this.height!==height||this.depth!==depth){
      this.width=width
      this.height=height
      this.depth=depth
      for(const t of this.textures){
        t.image.width=width
        t.image.height=height
        t.image.depth=depth
        t.isArrayTexture=depth>1
      }
      this.dispose()
    }
    this.viewport.set(0,0,width,height)
    this.scissor.set(0,0,width,height)
  }
  clone(){return new this.constructor().copy(this)}
  copy(o){
    this.width=o.width
    this.height=o.height
    this.depth=o.depth
    this.scissor.copy(o.scissor)
    this.scissorTest=o.scissorTest
    this.viewport.copy(o.viewport)
    this.textures.length=0
    for(const from of o.textures){
      const t=from.clone()
      t.isRenderTargetTexture=true
      t.renderTarget=this
      t.source=new Source(Object.assign({},from.image))
      this.textures.push(t)
    }
    this.depthBuffer=o.depthBuffer
    this.stencilBuffer=o.stencilBuffer
    this.resolveDepthBuffer=o.resolveDepthBuffer
    this.resolveStencilBuffer=o.resolveStencilBuffer
    if(o.depthTexture!==null)this.depthTexture=o.depthTexture.clone()
    this.samples=o.samples
    return this
  }
  dispose(){this.dispatchEvent({type:'dispose'})}
}
// The name the old WebGL renderer goes by; the game asks for its targets under it.
export class WebGLRenderTarget extends RenderTarget{
  constructor(width,height,options){
    super(width,height,options)
    this.isWebGLRenderTarget=true
  }
}
