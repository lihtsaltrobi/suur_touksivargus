// B1982: another paint, without three.js's questions. r182 works out for every thing drawn which program it needs: some sixty settings
// of the paint, the shape, the lights and the target, then every value by its name, then the shape's lists. On a phone four
// draws of ten were such, of a paint and a thing that three.js had drawn before just so, and each took nine times as long as one more
// thing of the paint in place. Here the same is told to the card in the same order as three.js would, and the questions are left
// out that the last draw by three.js's own way has answered for the whole pass (told): the lights, the target's colours, the sky.
// What may differ from draw to draw is asked (may), and whatever is not known goes three.js's own way (straight.js).
import {T} from './art.js'

// The paints whose values are laid out here. Not those that change from draw to draw, nor glass and lacquer (MeshPhysicalMaterial).
export const known=m=>(m.isMeshStandardMaterial===true&&m.isMeshPhysicalMaterial!==true||m.isMeshLambertMaterial===true||m.isMeshBasicMaterial===true||
  m.isMeshDepthMaterial===true||m.isSpriteMaterial===true)&&!m.wireframe&&!m.envMap&&!m.clippingPlanes

const turned=new T.Euler(),way=new T.Matrix4()
function lay(texture,to){if(texture.matrixAutoUpdate===true)texture.updateMatrix();to.value.copy(texture.matrix)}
// The pictures a paint may have, and what goes with each: [names], how it is laid out.
const behind=m=>m.side===T.BackSide
const pictures={map:null,alphaMap:null,emissiveMap:null,specularMap:null,metalnessMap:null,roughnessMap:null,
  bumpMap:[['bumpScale'],(b,m)=>{b.bumpScale.value=behind(m)?-m.bumpScale:m.bumpScale}],
  normalMap:[['normalScale'],(b,m)=>{b.normalScale.value.copy(m.normalScale);if(behind(m))b.normalScale.value.negate()}],
  displacementMap:[['displacementScale','displacementBias'],(b,m)=>{b.displacementScale.value=m.displacementScale;b.displacementBias.value=m.displacementBias}],
  lightMap:[['lightMapIntensity'],(b,m)=>{b.lightMapIntensity.value=m.lightMapIntensity}],
  aoMap:[['aoMapIntensity'],(b,m)=>{b.aoMapIntensity.value=m.aoMapIntensity}]}
const SKY=['envMap','envMapRotation','flipEnvMap','reflectivity','ior','refractionRatio']
export const LIGHTS=['ambientLightColor','lightProbe','directionalLights','directionalLightShadows','pointLights','pointLightShadows','spotLights',
  'spotLightShadows','rectAreaLights','hemisphereLights']
const MAPS=['directionalShadowMap','spotShadowMap','pointShadowMap']
// Which of three.js's values a program reads at all (ids, its list), at hand: they were looked up by their names some forty at a draw.
export function sheet(ids,b,standard){
  const has=id=>ids.includes(id),of=id=>has(id)?b[id]:null,picked=[]
  for(const [name,more] of Object.entries(pictures)){
    if(!standard&&(name==='metalnessMap'||name==='roughnessMap'))continue
    if([name,name+'Transform',...more?more[0]:[]].some(has))picked.push({name,to:b[name],lies:b[name+'Transform'],more:more?more[1]:null})
  }
  return {b,opacity:of('opacity'),diffuse:of('diffuse'),emissive:of('emissive'),alphaTest:of('alphaTest'),rotation:of('rotation'),
    metalness:standard?of('metalness'):null,roughness:standard?of('roughness'):null,pictures:picked,sky:SKY.some(has),strength:of('envMapIntensity'),
    foggy:['fogColor','fogNear','fogFar','fogDensity'].some(has),haze:of('fogColor'),near:of('fogNear'),far:of('fogFar'),dense:of('fogDensity'),lights:LIGHTS.map(name=>b[name]).filter(Boolean),
    shades:MAPS.map(name=>({name,list:b[name]})).filter(q=>q.list)}
}
// A paint's values into the list its program is told from: three.js's refreshMaterialUniforms (r182) for the paints known above.
export function values(q,m,own){
  if(q.opacity)q.opacity.value=m.opacity
  if(q.diffuse&&m.color)q.diffuse.value.copy(m.color)
  if(q.emissive&&m.emissive)q.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity)
  if(q.metalness)q.metalness.value=m.metalness
  if(q.roughness)q.roughness.value=m.roughness
  if(q.rotation)q.rotation.value=m.rotation
  if(q.alphaTest&&m.alphaTest>0)q.alphaTest.value=m.alphaTest
  for(let i=0;i<q.pictures.length;i++){
    const {name,to,lies,more}=q.pictures[i],texture=m[name]
    if(texture){to.value=texture;lay(texture,lies);if(more)more(q.b,m)}
  }
  const sky=q.sky&&own.envMap
  if(sky){
    const {b}=q,cube=sky.isCubeTexture&&sky.isRenderTargetTexture===false
    b.envMap.value=sky;turned.copy(own.envMapRotation);turned.x*=-1;turned.y*=-1;turned.z*=-1
    if(cube){turned.y*=-1;turned.z*=-1}
    b.envMapRotation.value.setFromMatrix4(way.makeRotationFromEuler(turned));b.flipEnvMap.value=cube?-1:1
    b.reflectivity.value=m.reflectivity;b.ior.value=m.ior;b.refractionRatio.value=m.refractionRatio
  }
}
export const words=map=>({modelViewMatrix:map.modelViewMatrix,normalMatrix:map.normalMatrix,modelMatrix:map.modelMatrix,receiveShadow:map.receiveShadow,
  bindMatrix:map.bindMatrix,bindMatrixInverse:map.bindMatrixInverse,boneTexture:map.boneTexture,projectionMatrix:map.projectionMatrix,viewMatrix:map.viewMatrix,
  cameraPosition:map.cameraPosition,isOrthographic:map.isOrthographic,directionalShadowMap:map.directionalShadowMap,spotShadowMap:map.spotShadowMap,
  pointShadowMap:map.pointShadowMap,toneMappingExposure:map.toneMappingExposure,center:map.center})

// given.textures: what three.js gives a uniform its pictures by (repeats.js).
export function nextPaint(renderer,given){
  const {state,properties}=renderer,gl=renderer.getContext(),eye=new T.Vector3(),deep=renderer.capabilities?.logarithmicDepthBuffer===true
  // What three.js has found out in this pass; lights and sky undefined: not yet.
  const pass={camera:null,root:null,colours:null,lights:undefined,sky:undefined,tone:0,haze:new T.Color()}
  const forget=()=>{pass.camera=null}
  // After a draw by three.js's own way.
  function told(camera,root,material){
    const own=properties.get(material)
    if(pass.camera!==camera||pass.root!==root){
      const to=renderer.getRenderTarget(),screen=to===null||to.isXRRenderTarget===true
      pass.camera=camera;pass.root=root;pass.lights=pass.sky=undefined;pass.colours=own.outputColorSpace
      pass.tone=screen?renderer.toneMapping:T.NoToneMapping
      const fog=root&&root.fog
      if(fog)fog.color.getRGB(pass.haze,to===null?renderer.outputColorSpace:screen?to.texture.colorSpace:T.ColorManagement.workingColorSpace)
    }
    if(own.needsLights)pass.lights=own.lightsStateVersion
    if(material.isMeshStandardMaterial&&!material.envMap)pass.sky=own.envMap
  }
  // Whether three.js would find nothing new about the paint: the program it has is the one to draw with.
  function may(camera,root,material,own){
    if(camera!==pass.camera||root!==pass.root||!given.textures||deep||renderer.localClippingEnabled||renderer.clippingPlanes.length)return false
    if(own.__version!==material.version||own.outputColorSpace!==pass.colours||own.toneMapping!==(material.toneMapped?pass.tone:T.NoToneMapping))return false
    if(own.needsLights&&own.lightsStateVersion!==pass.lights)return false
    if(material.isMeshStandardMaterial?own.envMap!==pass.sky||pass.sky===undefined:own.envMap)return false
    if(material.fog===true&&own.fog!==(root?root.fog:null))return false
    return own.uniformsList?.packed===true&&known(material)
  }
  // Program, paint and what belongs to the thing, up to its place in the world. u: the program's own words by name.
  function put(camera,root,material,object,own,u){
    const {textures}=given,list=own.uniformsList,b=own.uniforms
    let q=list.sheet
    if(q?.b!==b)q=list.sheet=sheet(list.ids,b,material.isMeshStandardMaterial===true)
    textures.resetTextureUnits()
    const fresh=state.useProgram(own.currentProgram.program)
    if(fresh){
      u.projectionMatrix?.setValue(gl,camera.projectionMatrix);u.viewMatrix?.setValue(gl,camera.matrixWorldInverse)
      u.cameraPosition?.setValue(gl,eye.setFromMatrixPosition(camera.matrixWorld))
      if(!material.isMeshDepthMaterial&&!material.isSpriteMaterial)u.isOrthographic?.setValue(gl,camera.isOrthographicCamera===true)
    }
    if(own.needsLights)for(let i=0;i<q.shades.length;i++){const {name,list}=q.shades[i];if(list.value?.length>0)u[name]?.setValue(gl,list.value,textures)}
    if(object.isSkinnedMesh){
      u.bindMatrix?.setValue(gl,object.bindMatrix);u.bindMatrixInverse?.setValue(gl,object.bindMatrixInverse)
      const {skeleton}=object
      if(skeleton.boneTexture===null)skeleton.computeBoneTexture()
      u.boneTexture?.setValue(gl,skeleton.boneTexture,textures)
    }
    own.receiveShadow=object.receiveShadow;u.receiveShadow?.setValue(gl,object.receiveShadow)
    if(q.strength&&material.isMeshStandardMaterial&&root&&root.environment)q.strength.value=root.environmentIntensity
    u.toneMappingExposure?.setValue(gl,renderer.toneMappingExposure)
    if(own.needsLights)for(let i=0;i<q.lights.length;i++)q.lights[i].needsUpdate=fresh
    const fog=q.foggy&&material.fog===true&&root&&root.fog
    if(fog){
      if(q.haze)q.haze.value.copy(pass.haze)
      if(fog.isFog){if(q.near)q.near.value=fog.near;if(q.far)q.far.value=fog.far}else if(fog.isFogExp2&&q.dense)q.dense.value=fog.density
    }
    values(q,material,own)
    for(let i=0;i<list.length;i++){const one=list[i],held=b[one.id];if(held.needsUpdate!==false)one.setValue(gl,held.value,textures)}
    if(material.isSpriteMaterial)u.center?.setValue(gl,object.center)
  }
  return {told,may,put,forget}
}
