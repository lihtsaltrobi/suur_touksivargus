// B1982: the canvases that pictures for the graphics card are painted on (house walls, street names, posters).
// Each took its memory three times over: the browser painted it on the graphics card, copied it from there into the
// texture and kept both, about 130 MB of canvases in the city and as much again for the copying. paper() is painted by the
// processor instead, and brief() gives its memory back as soon as the texture has it. It is painted again only when
// it is needed anew: when the browser has taken the graphics away (main.js), all the pictures go there once more.
// Not for a canvas that is read, drawn from or painted on later (a health bar, the map).
const live=new Set()
// B1982: what a canvas is told to draw is drawn when it is read. Between two steps of a painting: done now, not all at once at the end.
export const dry=g=>{g.getImageData(0,0,1,1)}
// A picture with letters painted before the game's font has come is painted again then. The font is here before the game starts
// (main.js), and painting it twice for nothing took as long as the first time.
export function lettered(paint){
  const f=globalThis.document?.fonts
  if(f&&!f.check?.('900 18px DM'))f.ready.then(paint)
}
let sweep=64
export function paper(width,height){
  const c=document.createElement('canvas')
  if(width)c.width=width
  if(height)c.height=height
  c.getContext('2d',{willReadFrequently:true}) // the first call decides who paints it
  return c
}
// maps: the textures of one painting; paint() paints all their canvases again, which have their old size and are blank.
export function brief(maps,paint){
  const q={paint,parts:maps.map(map=>({canvas:map.image,width:map.image.width,height:map.image.height}))}
  maps.forEach((map,i)=>{
    const {canvas}=q.parts[i]
    map.userData.painting=q // lives as long as its texture
    // three.js calls it when the texture has the picture, mipmaps and all.
    map.onUpdate=()=>{canvas.width=canvas.height=0}
  })
  live.add(new WeakRef(maps[0]))
  if(live.size>sweep){for(const r of live)if(!r.deref())live.delete(r);sweep=Math.max(64,2*live.size)}
  return maps[0]
}
export function refill(){
  for(const r of live){
    const q=r.deref()?.userData.painting
    if(!q){live.delete(r);continue}
    if(q.parts.every(p=>p.canvas.width===p.width))continue
    for(const p of q.parts){p.canvas.width=p.width;p.canvas.height=p.height}
    q.paint()
  }
}
// B1982: a picture of a megapixel takes 4 to 10 ms to send to the card, and went in the picture of the game that first drew it. A tile's builder
// sends it in strips instead, each in a step of its own, before the tile is shown (WebGL). three.js makes the texture without its picture
// (source.dataReady) and is told that it is not sent (HALF) until all of it is:
// drawn before that, or left half done by a tile that is given up, it is sent whole by three.js itself, as ever.
let card=null
export const HALF=-1
// three.js's numbers (this file is without three.js)
const RG=1030,RGBA=1023,BYTE=1009
export const sender=renderer=>{card=renderer?.isWebGLRenderer?renderer:null}
const STRIP=96
export function* sending(map,rest=function*(){yield}){
  const c=map.image,{width:W,height:H,data}=c,g=!data&&c.getContext('2d'),renderer=card
  if(!renderer?.initTexture||H<=STRIP||Math.max(W,H)>renderer.capabilities.maxTextureSize||renderer.getContext().isContextLost())return
  const gl=renderer.getContext(),{source,onUpdate}=map,of=()=>renderer.properties.get(map).__webglTexture
  if(of()&&renderer.properties.get(map).__version!==HALF)return
  source.dataReady=false;map.onUpdate=null
  try{renderer.initTexture(map)}finally{source.dataReady=true;map.onUpdate=onUpdate}
  const texture=of(),{version}=map,n=map.format===RG?2:4,known=renderer.properties.get(map),origin=renderer.properties.get(source)
  known.__version=origin.__version=HALF
  for(let y=0;y<H;y+=STRIP){
    yield* rest()
    if(of()!==texture||known.__version!==HALF||map.version!==version||c.width!==W||c.data!==data)return
    const h=Math.min(STRIP,H-y)
    renderer.state.bindTexture(gl.TEXTURE_2D,texture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,map.flipY);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,map.premultiplyAlpha);gl.pixelStorei(gl.UNPACK_ALIGNMENT,map.unpackAlignment)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
    if(data){gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,W,h,n===2?gl.RG:gl.RGBA,gl.UNSIGNED_BYTE,data,y*W*n);continue}
    // (As numbers: with a canvas, UNPACK_SKIP_ROWS counts from the other end when the picture is turned over.)
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,map.flipY?H-y-h:y,W,h,gl.RGBA,gl.UNSIGNED_BYTE,g.getImageData(0,y,W,h).data)
  }
  renderer.state.bindTexture(gl.TEXTURE_2D,texture)
  if(map.generateMipmaps!==false)gl.generateMipmap(gl.TEXTURE_2D)
  known.__version=version;origin.__version=source.version
  onUpdate?.(map)
}
// B1982: the pictures of these materials go to the card before what wears them is shown (unseen.js warming). A new square of the city sent its adverts,
// posters, signs and house walls all in the picture that first drew it: six of them, 88 ms on a phone's settings. The big ones go in strips.
// userData.sends: the textures a material has in uniforms of its own.
const BIG=1<<18,bytes=t=>t.image.data?t.type===BYTE&&(t.format===RG||t.format===RGBA)&&t.image.data.length===t.image.width*t.image.height*(t.format===RG?2:4):!!t.userData.painting
export function* ahead(materials,rest=function*(){yield}){
  if(!card?.initTexture)return
  const met=new Set()
  for(const m of materials)for(const t of [...Object.values(m),...(m.userData?.sends||[])]){
    if(!t?.isTexture||met.has(t))continue
    met.add(t)
    const {image}=t
    if(!t.version||t.isRenderTargetTexture||t.isVideoTexture||t.isCubeTexture||t.isCompressedTexture||t.isData3DTexture||t.isDataArrayTexture||!image?.width||image.complete===false)continue
    if(card.properties.get(t).__version===t.version)continue
    yield* rest()
    if(image.width*image.height>=BIG&&bytes(t)&&!t.mipmaps?.length)yield* sending(t,rest)
    else if(image.width&&!card.getContext().isContextLost())card.initTexture(t)
  }
}
