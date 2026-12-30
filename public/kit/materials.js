// What a surface looks like, as plain records (B2299). own/text.js makes the shader of them; the old WebGL renderer reads the same fields.
// Names, defaults and the order of copying are three.js's (r182). Fields nobody in the game sets are still there with their defaults, because the renderers read them.
import {EventDispatcher} from './events.js'
import {Color,Euler,MathUtils,Vector2} from './math.js'
import {AddEquation,AlwaysStencilFunc,BasicDepthPacking,FrontSide,KeepStencilOp,LessEqualDepth,MultiplyOperation,NormalBlending,OneMinusSrcAlphaFactor,SrcAlphaFactor,TangentSpaceNormalMap} from './constants.js'

let materials=0
export class Material extends EventDispatcher{
  constructor(){
    super()
    this.isMaterial=true
    Object.defineProperty(this,'id',{value:materials++})
    this.uuid=MathUtils.generateUUID()
    this.name=''
    this.type='Material'
    this.blending=NormalBlending
    this.side=FrontSide
    this.vertexColors=false
    this.opacity=1
    this.transparent=false
    this.alphaHash=false
    this.blendSrc=SrcAlphaFactor
    this.blendDst=OneMinusSrcAlphaFactor
    this.blendEquation=AddEquation
    this.blendSrcAlpha=null
    this.blendDstAlpha=null
    this.blendEquationAlpha=null
    this.blendColor=new Color(0,0,0)
    this.blendAlpha=0
    this.depthFunc=LessEqualDepth
    this.depthTest=true
    this.depthWrite=true
    this.stencilWriteMask=255
    this.stencilFunc=AlwaysStencilFunc
    this.stencilRef=0
    this.stencilFuncMask=255
    this.stencilFail=KeepStencilOp
    this.stencilZFail=KeepStencilOp
    this.stencilZPass=KeepStencilOp
    this.stencilWrite=false
    this.clippingPlanes=null
    this.clipIntersection=false
    this.clipShadows=false
    this.shadowSide=null
    this.colorWrite=true
    this.precision=null
    this.polygonOffset=false
    this.polygonOffsetFactor=0
    this.polygonOffsetUnits=0
    this.dithering=false
    this.alphaToCoverage=false
    this.premultipliedAlpha=false
    this.forceSinglePass=false
    this.allowOverride=true
    this.visible=true
    this.toneMapped=true
    this.userData={}
    this.version=0
    this._alphaTest=0
  }
  // with a threshold and without one are different shaders
  get alphaTest(){return this._alphaTest}
  set alphaTest(v){if(this._alphaTest>0!==v>0)this.version++;this._alphaTest=v}
  onBeforeRender(){}
  onBeforeCompile(){}
  customProgramCacheKey(){return this.onBeforeCompile.toString()}
  setValues(values){
    if(values===undefined)return
    for(const name in values){
      const v=values[name],old=this[name]
      if(v===undefined||old===undefined){console.warn(`${this.type}: '${name}' ${v===undefined?'has no value':'is not a property of it'}.`);continue}
      if(old&&old.isColor)old.set(v)
      else if(old&&old.isVector3&&v&&v.isVector3)old.copy(v)
      else this[name]=v
    }
  }
  clone(){return new this.constructor().copy(this)}
  copy(o){
    this.name=o.name
    this.blending=o.blending
    this.side=o.side
    this.vertexColors=o.vertexColors
    this.opacity=o.opacity
    this.transparent=o.transparent
    this.blendSrc=o.blendSrc
    this.blendDst=o.blendDst
    this.blendEquation=o.blendEquation
    this.blendSrcAlpha=o.blendSrcAlpha
    this.blendDstAlpha=o.blendDstAlpha
    this.blendEquationAlpha=o.blendEquationAlpha
    this.blendColor.copy(o.blendColor)
    this.blendAlpha=o.blendAlpha
    this.depthFunc=o.depthFunc
    this.depthTest=o.depthTest
    this.depthWrite=o.depthWrite
    this.stencilWriteMask=o.stencilWriteMask
    this.stencilFunc=o.stencilFunc
    this.stencilRef=o.stencilRef
    this.stencilFuncMask=o.stencilFuncMask
    this.stencilFail=o.stencilFail
    this.stencilZFail=o.stencilZFail
    this.stencilZPass=o.stencilZPass
    this.stencilWrite=o.stencilWrite
    this.clippingPlanes=o.clippingPlanes?o.clippingPlanes.map(p=>p.clone()):null
    this.clipIntersection=o.clipIntersection
    this.clipShadows=o.clipShadows
    this.shadowSide=o.shadowSide
    this.colorWrite=o.colorWrite
    this.precision=o.precision
    this.polygonOffset=o.polygonOffset
    this.polygonOffsetFactor=o.polygonOffsetFactor
    this.polygonOffsetUnits=o.polygonOffsetUnits
    this.dithering=o.dithering
    this.alphaTest=o.alphaTest
    this.alphaHash=o.alphaHash
    this.alphaToCoverage=o.alphaToCoverage
    this.premultipliedAlpha=o.premultipliedAlpha
    this.forceSinglePass=o.forceSinglePass
    this.allowOverride=o.allowOverride
    this.visible=o.visible
    this.toneMapped=o.toneMapped
    this.userData=JSON.parse(JSON.stringify(o.userData))
    return this
  }
  dispose(){this.dispatchEvent({type:'dispose'})}
  set needsUpdate(yes){if(yes===true)this.version++}
}

// The fields of one kind beyond Material's, copied by name: a colour, a vector or an angle into the one that is there, anything else as it is.
const takeOver=(to,from,names)=>{
  for(let i=0;i<names.length;i++){
    const n=names[i],v=from[n],old=to[n]
    if(old!==null&&typeof old==='object'&&(old.isColor||old.isVector2||old.isEuler))old.copy(v)
    else to[n]=v
  }
  return to
}
const wires=['wireframe','wireframeLinewidth'],caps=['wireframeLinecap','wireframeLinejoin'],
  bent=['bumpMap','bumpScale','normalMap','normalMapType','normalScale','displacementMap','displacementScale','displacementBias'],
  baked=['lightMap','lightMapIntensity','aoMap','aoMapIntensity'],glow=['emissive','emissiveMap','emissiveIntensity'],mirror=['envMap','envMapRotation','combine','reflectivity','refractionRatio']

const lit=m=>{m.emissive=new Color(0);m.emissiveIntensity=1;m.emissiveMap=null}
const bumpy=m=>{
  m.bumpMap=null
  m.bumpScale=1
  m.normalMap=null
  m.normalMapType=TangentSpaceNormalMap
  m.normalScale=new Vector2(1,1)
  m.displacementMap=null
  m.displacementScale=1
  m.displacementBias=0
}
const lightMaps=m=>{m.lightMap=null;m.lightMapIntensity=1;m.aoMap=null;m.aoMapIntensity=1}
const wire=m=>{m.wireframe=false;m.wireframeLinewidth=1;m.wireframeLinecap='round';m.wireframeLinejoin='round'}
const mirrors=m=>{m.combine=MultiplyOperation;m.reflectivity=1;m.refractionRatio=.98}

const basicNames=['color','map',...baked,'specularMap','alphaMap',...mirror,...wires,...caps,'fog']
export class MeshBasicMaterial extends Material{
  constructor(values){
    super()
    this.isMeshBasicMaterial=true
    this.type='MeshBasicMaterial'
    this.color=new Color(0xffffff)
    this.map=null
    lightMaps(this)
    this.specularMap=null
    this.alphaMap=null
    this.envMap=null
    this.envMapRotation=new Euler()
    mirrors(this)
    wire(this)
    this.fog=true
    this.setValues(values)
  }
  copy(o){return takeOver(super.copy(o),o,basicNames)}
}

const lambertNames=['color','map',...baked,...glow,...bent,'specularMap','alphaMap',...mirror,...wires,...caps,'flatShading','fog']
export class MeshLambertMaterial extends Material{
  constructor(values){
    super()
    this.isMeshLambertMaterial=true
    this.type='MeshLambertMaterial'
    this.color=new Color(0xffffff)
    this.map=null
    lightMaps(this)
    lit(this)
    bumpy(this)
    this.specularMap=null
    this.alphaMap=null
    this.envMap=null
    this.envMapRotation=new Euler()
    mirrors(this)
    wire(this)
    this.flatShading=false
    this.fog=true
    this.setValues(values)
  }
  copy(o){return takeOver(super.copy(o),o,lambertNames)}
}

const standardNames=['color','roughness','metalness','map',...baked,...glow,...bent,'roughnessMap','metalnessMap','alphaMap','envMap','envMapRotation','envMapIntensity',...wires,...caps,'flatShading','fog']
export class MeshStandardMaterial extends Material{
  constructor(values){
    super()
    this.isMeshStandardMaterial=true
    this.type='MeshStandardMaterial'
    this.defines={STANDARD:''}
    this.color=new Color(0xffffff)
    this.roughness=1
    this.metalness=0
    this.map=null
    lightMaps(this)
    lit(this)
    bumpy(this)
    this.roughnessMap=null
    this.metalnessMap=null
    this.alphaMap=null
    this.envMap=null
    this.envMapRotation=new Euler()
    this.envMapIntensity=1
    wire(this)
    this.flatShading=false
    this.fog=true
    this.setValues(values)
  }
  copy(o){
    super.copy(o)
    this.defines={STANDARD:''}
    return takeOver(this,o,standardNames)
  }
}

// The physical one adds coats, cloth and glass. Six of its strengths are switches too: above nought the shader has more in it.
const physicalNames=['anisotropy','anisotropyRotation','anisotropyMap','clearcoat','clearcoatMap','clearcoatRoughness','clearcoatRoughnessMap','clearcoatNormalMap','clearcoatNormalScale','dispersion','ior','iridescence','iridescenceMap',
  'iridescenceIOR','iridescenceThicknessMap','sheen','sheenColor','sheenColorMap','sheenRoughness','sheenRoughnessMap','transmission','transmissionMap','thickness','thicknessMap','attenuationDistance','attenuationColor',
  'specularIntensity','specularIntensityMap','specularColor','specularColorMap']
export class MeshPhysicalMaterial extends MeshStandardMaterial{
  constructor(values){
    super()
    this.isMeshPhysicalMaterial=true
    this.defines={STANDARD:'',PHYSICAL:''}
    this.type='MeshPhysicalMaterial'
    this.anisotropyRotation=0
    this.anisotropyMap=null
    this.clearcoatMap=null
    this.clearcoatRoughness=0
    this.clearcoatRoughnessMap=null
    this.clearcoatNormalScale=new Vector2(1,1)
    this.clearcoatNormalMap=null
    this.ior=1.5
    // how strongly glass mirrors is the same thing as how much it bends light, said another way
    Object.defineProperty(this,'reflectivity',{get(){return MathUtils.clamp(2.5*(this.ior-1)/(this.ior+1),0,1)},set(v){this.ior=(1+.4*v)/(1-.4*v)}})
    this.iridescenceMap=null
    this.iridescenceIOR=1.3
    this.iridescenceThicknessRange=[100,400]
    this.iridescenceThicknessMap=null
    this.sheenColor=new Color(0)
    this.sheenColorMap=null
    this.sheenRoughness=1
    this.sheenRoughnessMap=null
    this.transmissionMap=null
    this.thickness=0
    this.thicknessMap=null
    this.attenuationDistance=Infinity
    this.attenuationColor=new Color(1,1,1)
    this.specularIntensity=1
    this.specularIntensityMap=null
    this.specularColor=new Color(1,1,1)
    this.specularColorMap=null
    this._anisotropy=0
    this._clearcoat=0
    this._dispersion=0
    this._iridescence=0
    this._sheen=0
    this._transmission=0
    this.setValues(values)
  }
  copy(o){
    super.copy(o)
    this.defines={STANDARD:'',PHYSICAL:''}
    takeOver(this,o,physicalNames)
    this.iridescenceThicknessRange=[...o.iridescenceThicknessRange]
    return this
  }
}
for(const n of ['anisotropy','clearcoat','iridescence','dispersion','sheen','transmission']){
  const at='_'+n
  Object.defineProperty(MeshPhysicalMaterial.prototype,n,{configurable:true,get(){return this[at]},set(v){if(this[at]>0!==v>0)this.version++;this[at]=v}})
}

const matcapNames=['color','matcap','map',...bent,'alphaMap',...wires,'flatShading','fog']
export class MeshMatcapMaterial extends Material{
  constructor(values){
    super()
    this.isMeshMatcapMaterial=true
    this.defines={MATCAP:''}
    this.type='MeshMatcapMaterial'
    this.color=new Color(0xffffff)
    this.matcap=null
    this.map=null
    bumpy(this)
    this.alphaMap=null
    this.wireframe=false
    this.wireframeLinewidth=1
    this.flatShading=false
    this.fog=true
    this.setValues(values)
  }
  copy(o){
    super.copy(o)
    this.defines={MATCAP:''}
    return takeOver(this,o,matcapNames)
  }
}

const depthNames=['depthPacking','map','alphaMap','displacementMap','displacementScale','displacementBias',...wires]
export class MeshDepthMaterial extends Material{
  constructor(values){
    super()
    this.isMeshDepthMaterial=true
    this.type='MeshDepthMaterial'
    this.depthPacking=BasicDepthPacking
    this.map=null
    this.alphaMap=null
    this.displacementMap=null
    this.displacementScale=1
    this.displacementBias=0
    this.wireframe=false
    this.wireframeLinewidth=1
    this.setValues(values)
  }
  copy(o){return takeOver(super.copy(o),o,depthNames)}
}

const lineNames=['color','map','linewidth','linecap','linejoin','fog']
export class LineBasicMaterial extends Material{
  constructor(values){
    super()
    this.isLineBasicMaterial=true
    this.type='LineBasicMaterial'
    this.color=new Color(0xffffff)
    this.map=null
    this.linewidth=1
    this.linecap='round'
    this.linejoin='round'
    this.fog=true
    this.setValues(values)
  }
  copy(o){return takeOver(super.copy(o),o,lineNames)}
}

const pointNames=['color','map','alphaMap','size','sizeAttenuation','fog']
export class PointsMaterial extends Material{
  constructor(values){
    super()
    this.isPointsMaterial=true
    this.type='PointsMaterial'
    this.color=new Color(0xffffff)
    this.map=null
    this.alphaMap=null
    this.size=1
    this.sizeAttenuation=true
    this.fog=true
    this.setValues(values)
  }
  copy(o){return takeOver(super.copy(o),o,pointNames)}
}

const spriteNames=['color','map','alphaMap','rotation','sizeAttenuation','fog']
export class SpriteMaterial extends Material{
  constructor(values){
    super()
    this.isSpriteMaterial=true
    this.type='SpriteMaterial'
    this.color=new Color(0xffffff)
    this.map=null
    this.alphaMap=null
    this.rotation=0
    this.sizeAttenuation=true
    this.transparent=true
    this.fog=true
    this.setValues(values)
  }
  copy(o){return takeOver(super.copy(o),o,spriteNames)}
}

// ---- a surface with a shader text of its own ----
const cloneable=v=>v&&(v.isColor||v.isMatrix3||v.isMatrix4||v.isVector2||v.isVector3||v.isVector4||v.isTexture||v.isQuaternion)
export function cloneUniforms(from){
  const to={}
  for(const block in from){
    to[block]={}
    for(const name in from[block]){
      const v=from[block][name]
      if(cloneable(v)){
        // what the card has drawn cannot be copied: the copy would be blank
        if(v.isRenderTargetTexture){console.warn('UniformsUtils: a render target\'s picture cannot be cloned through it.');to[block][name]=null}
        else to[block][name]=v.clone()
      }else to[block][name]=Array.isArray(v)?v.slice():v
    }
  }
  return to
}
export function mergeUniforms(list){
  const all={}
  for(const one of list){
    const own=cloneUniforms(one)
    for(const n in own)all[n]=own[n]
  }
  return all
}
export const UniformsUtils={clone:cloneUniforms,merge:mergeUniforms}
const plainVertex='void main() {\n\tgl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n}',
  plainFragment='void main() {\n\tgl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );\n}'
export class ShaderMaterial extends Material{
  constructor(values){
    super()
    this.isShaderMaterial=true
    this.type='ShaderMaterial'
    this.defines={}
    this.uniforms={}
    this.uniformsGroups=[]
    this.vertexShader=plainVertex
    this.fragmentShader=plainFragment
    this.linewidth=1
    this.wireframe=false
    this.wireframeLinewidth=1
    this.fog=false
    this.lights=false
    this.clipping=false
    this.forceSinglePass=true
    this.extensions={clipCullDistance:false,multiDraw:false}
    this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]}
    this.index0AttributeName=undefined
    this.uniformsNeedUpdate=false
    this.glslVersion=null
    if(values!==undefined)this.setValues(values)
  }
  copy(o){
    super.copy(o)
    this.fragmentShader=o.fragmentShader
    this.vertexShader=o.vertexShader
    this.uniforms=cloneUniforms(o.uniforms)
    this.uniformsGroups=o.uniformsGroups.map(g=>g.clone())
    this.defines=Object.assign({},o.defines)
    this.wireframe=o.wireframe
    this.wireframeLinewidth=o.wireframeLinewidth
    this.fog=o.fog
    this.lights=o.lights
    this.clipping=o.clipping
    this.extensions=Object.assign({},o.extensions)
    this.glslVersion=o.glslVersion
    this.defaultAttributeValues=Object.assign({},o.defaultAttributeValues)
    this.index0AttributeName=o.index0AttributeName
    this.uniformsNeedUpdate=o.uniformsNeedUpdate
    return this
  }
}
