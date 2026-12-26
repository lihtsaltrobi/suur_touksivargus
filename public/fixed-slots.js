// B1982: fewer orders to the graphics card for the pictures its programs read. three.js gives them out to the texture
// slots in each program's own order, so the few that nearly every program reads (the sun's shadow maps, the clouds'
// shade, a table of the light) were put into a new slot some hundred times a picture. They have slots of their own here,
// above the sixteen three.js gives out, and stay in them. The figures' joints, a small picture each and new in every
// frame, go up in one order in place of eleven.
import {isWebGPU} from './renderer-rules.js'
import {onSetup,renderer,testApi} from './game.js'

const FIRST=16,stats={on:true,pinned:0,joints:0}
// name -> its first slot; the shadow maps are up to four.
const slots={directionalShadowMap:16,cloudMap:20,dfgLUT:21,uGrain:22,uDetail:23,boneTexture:24}
let gl=null,able=false
// What three.js gives a uniform its pictures by, once a figure's joints have been sent to their own slot (straight.js).
export const joints={textures:null}
export const slotOf=id=>able&&stats.on?slots[id]:undefined
// Stands in for three.js's giver of slots while one uniform is set.
export function giver(first){
  let real=null,next=first
  return {
    from(textures){real=textures;next=first;return this},
    allocateTextureUnit(){return next++},
    setTexture2D(t,k){real.setTexture2D(t,k)},setTexture3D(t,k){real.setTexture3D(t,k)},
    setTextureCube(t,k){real.setTextureCube(t,k)},setTexture2DArray(t,k){real.setTexture2DArray(t,k)},
    isReversedDepthBuffer(){return real.isReversedDepthBuffer()}}
}
// The joints' picture is on the card already and only its numbers are new: three.js would tell it all of its settings again.
function numbers(t,slot){
  const {properties,state}=renderer,q=properties.get(t),{data,width,height}=t.image
  if(!q.__webglTexture||q.__version===undefined||q.__version===t.version||q.jointsWide!==width)return
  state.bindTexture(gl.TEXTURE_2D,q.__webglTexture,gl.TEXTURE0+slot);state.activeTexture(gl.TEXTURE0+slot)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,t.unpackAlignment);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,width,height,gl.RGBA,gl.FLOAT,data)
  q.__version=t.version;properties.get(t.source).__version=t.source.version
  stats.joints++
}
export function pin(u){
  if(!Object.hasOwn(slots,u.id)||u.id==='directionalShadowMap')return // repeats.js sees to the shadow maps
  const send=u.setValue,slot=slots[u.id],give=giver(slot),bones=u.id==='boneTexture'
  stats.pinned++
  u.setValue=function(g,v,textures){
    if(!able||!stats.on||!v){if(bones)joints.textures=null;return send.call(u,g,v,textures)}
    if(bones){numbers(v,slot);joints.textures=textures}
    send.call(u,g,v,give.from(textures))
    if(bones)renderer.properties.get(v).jointsWide=v.image.width
  }
}
// The settings for sending pixels are told again before each picture sent, though they hardly ever change.
function store(){
  const send=gl.pixelStorei.bind(gl),had=new Map()
  gl.pixelStorei=(name,value)=>{if(had.get(name)===value)return;had.set(name,value);send(name,value)}
  renderer.domElement.addEventListener('webglcontextrestored',()=>had.clear())
  // The later pieces of a picture (slices.js) wipe nothing, but three.js still gives the order.
  const wipe=gl.clear.bind(gl)
  gl.clear=mask=>{if(mask)wipe(mask)}
}
onSetup(()=>{
  if(isWebGPU(renderer))return
  gl=renderer.getContext()
  able=gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS)>=FIRST+10
  store()
})
testApi({fixedSlots:stats})
