// B1706: the small text signs share atlas pages instead of a 768 px canvas, a texture and a material each (prims-art.js
// sign(), brand-sign.js, the bus stops' name boards). As the shop signs' atlas (B1280, shop-signs.js) a page keeps no
// colours, only two masks: red where the sign shows its ink (the letters, a badge), green where it is there at all
// (its board with the rounded corners); the quad carries the two colours. Two bytes a pixel instead of four, and no
// canvas kept. A sign is drawn once into a spot of a 2048 × 1024 page, sized by how big it is in the world
// (sign-atlas-rules.js signPixels); the same sign twice (the same text, colours and size) shares one spot and one quad
// shape. Each page has one see-through and one solid material, so the planes of a page can be merged into one mesh
// (prims-art.js batch()). A spot is given back when its last sign is disposed, or, for a sign that is only dropped,
// when it is collected; an empty page goes with its texture.
// The sprites over people keep a canvas each (each has its own material to fade or turn), but sized the same way and
// shared by equal sprites.
import * as T from './vendor/three.module.min.js'
import {PAGE,GAP,packer,place,unplace,fill,changed} from './sign-atlas-rules.js'
import {paper,brief,sender,HALF} from './paper.js'

const pages=[],spots=new Map(),LOW=new Uint8Array(new Uint16Array([1]).buffer)[0]===1
function pageMaterial(tex,transparent){
  const m=new T.MeshBasicMaterial({transparent})
  m.onBeforeCompile=s=>{
    s.uniforms.uSignPage={value:tex}
    s.vertexShader='attribute vec3 signInk;attribute vec3 signBack;varying vec3 vSignInk;varying vec3 vSignBack;varying vec2 vSignUv;\n'+
      s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSignInk=signInk;vSignBack=signBack;vSignUv=uv;')
    s.fragmentShader='uniform sampler2D uSignPage;varying vec3 vSignInk;varying vec3 vSignBack;varying vec2 vSignUv;\n'+
      s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec2 signMask=texture2D(uSignPage,vSignUv).rg;
diffuseColor.rgb*=mix(vSignBack,vSignInk,signMask.r);diffuseColor.a*=signMask.g;`)
  }
  m.customProgramCacheKey=()=>'b1706'+transparent
  m.userData.sends=[tex] // paper.js ahead
  return m
}
function newPage(){
  const data=new Uint8Array(PAGE.w*PAGE.h*2),tex=new T.DataTexture(data,PAGE.w,PAGE.h,T.RGFormat,T.UnsignedByteType)
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=4;tex.needsUpdate=true
  tex.name='sign atlas'
  const page={data,pairs:new Uint16Array(data.buffer),tex,news:[],pack:packer(),at:-1e9,timer:0,mats:{clear:pageMaterial(tex,true),solid:pageMaterial(tex,false)}}
  pages.push(page);return page
}
// The page's pixels go to the graphics card at most five times a second: a tile adds its signs over many frames and
// each time the page's mipmaps are made anew. B1732: only what has changed goes (4 MB before, for every few signs).
let card=null,board=null // WebGL's renderer, or WebGPU's
export function sentBy(renderer){sender(renderer);card=renderer?.isWebGLRenderer?renderer:null;board=renderer?.isWebGPURenderer?renderer:null} // main.js; without it whole pages
// B1674: the same under WebGPU. B1982: only the sign's own rows are handed over: whoever carries the orders to the card (gpu.mjs on the
// Xbox) copies all it is given, and that was the page, 4 MB for each new sign.
const rowsOf=(data,{x,y,w,h})=>{const row=w*2,out=new Uint8Array(row*h);for(let j=0,from=(y*PAGE.w+x)*2;j<h;j++,from+=PAGE.w*2)out.set(data.subarray(from,from+row),j*row);return out}
export function sendParts({backend,_textures:kept},{tex,news,data}){
  const {texture}=backend.get(tex)
  if(!texture||kept.get(tex).version!==tex.version){tex.needsUpdate=true;news.length=0;return}
  if(!news.length)return
  for(const r of news)backend.device.queue.writeTexture({texture,origin:[r.x,r.y]},rowsOf(data,r),{bytesPerRow:r.w*2},[r.w,r.h])
  backend.generateMipmaps(tex);news.length=0
}
function send(page){
  if(board?.isOwnRenderer){ // own/store.js; what it has not sent yet goes whole
    if(!board.store.part(page.tex,page.news))page.tex.needsUpdate=true
    page.news.length=0;return
  }
  if(board)return sendParts(board,page)
  const {tex,news}=page,there=card?.properties.get(tex)
  if(there?.__version===HALF){touch(page);return} // on its way in strips (paper.js): what is new may lie in one already sent
  // Never drawn yet, or lost with the card's context: all of it goes when it is.
  if(!there?.__webglTexture||there.__version!==tex.version){if(!card)tex.needsUpdate=true;news.length=0;return}
  if(!news.length)return
  // Not three.js's copyTextureToTexture(): it asks the card for five settings first, and the answer waited 5 to 75 ms for
  // everything queued before it.
  const gl=card.getContext()
  card.state.bindTexture(gl.TEXTURE_2D,there.__webglTexture)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH,PAGE.w)
  for(const {x,y,w,h} of news)gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,w,h,gl.RG,gl.UNSIGNED_BYTE,page.data,(y*PAGE.w+x)*2)
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0) // as three.js expects it
  gl.generateMipmap(gl.TEXTURE_2D)
  news.length=0
}
function touch(page){
  if(page.timer)return
  const wait=page.at+200-performance.now()
  const go=()=>{page.timer=0;page.at=performance.now();send(page)}
  if(wait<=0)go();else page.timer=setTimeout(go,wait)
}
// One canvas to draw a sign on before its masks are read off it.
let scratch=null
function draft(w,h){
  if(!scratch){const c=document.createElement('canvas');scratch=c.getContext('2d',{willReadFrequently:true})}
  const c=scratch.canvas
  if(c.width<w||c.height<h){c.width=Math.max(c.width,w);c.height=Math.max(c.height,h)}
  scratch.setTransform(1,0,0,1,0,0);scratch.clearRect(0,0,w,h)
  return scratch
}
// A colour as linear red, green and blue for the quad, or null when it is see-through (a canvas reads any CSS colour).
const linear=new Map(),tone=new T.Color()
function rgb(css){
  if(!linear.has(css)){
    const g=draft(1,1);g.fillStyle='#000';g.fillStyle=css
    const m=g.fillStyle.match(/rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/)
    linear.set(css,m&&+m[4]===0?null:tone.setStyle(m?`rgb(${m[1]},${m[2]},${m[3]})`:g.fillStyle).toArray())
  }
  return linear.get(css)
}
// The spot of a sign: key names what it shows, w × h its pixels; paint(ctx, w, h, back, ink) draws all of it, its board
// and what is cut out of the ink in the one colour, its ink in the other, with the origin at its top left corner.
// back and ink: its two colours (CSS); solid: no see-through border (a board's edge runs into it).
// Returns {page, x, y, w, h, uv, refs}; give it back with drop().
export function spot(key,w,h,paint,{back,ink,solid=false}){
  let s=spots.get(key)
  if(s){s.refs++;return s}
  let page=null,r=null
  for(const p of pages){r=place(p.pack,w,h);if(r){page=p;break}}
  if(!r){page=newPage();r=place(page.pack,w,h)}
  // Drawn once in white on black, or on nothing where its board is see-through: where the sign is at all is the alpha,
  // where it shows its ink the white. B1737: it was drawn and read back twice, most of what a new sign cost.
  const g=draft(w,h);paint(g,w,h,rgb(back)?'#000':'rgba(0,0,0,0)','#fff')
  const drawn=g.getImageData(0,0,w,h).data
  const {data}=page,W=PAGE.w,x0=r.x-GAP,y0=r.y-GAP
  for(let j=0;j<h+2*GAP;j++)data.fill(0,((y0+j)*W+x0)*2,((y0+j)*W+x0+r.W)*2)
  // B1982: a pixel at a time, not its bytes: the ink from its lowest byte, the alpha from its highest.
  if(LOW&&drawn.byteOffset%4===0){
    const from=new Uint32Array(drawn.buffer,drawn.byteOffset,w*h),to=page.pairs
    for(let j=0,k=0;j<h;j++)for(let o=(r.y+j)*W+r.x,end=o+w;o<end;o++,k++){const v=from[k];to[o]=v&255|v>>>16&65280}
  }else for(let j=0;j<h;j++)for(let i=0,o=((r.y+j)*W+r.x)*2,k=j*w*4;i<w;i++,o+=2,k+=4){data[o]=drawn[k];data[o+1]=drawn[k+3]}
  if(solid){
    // The board's edge pixels run on into its border, so its far mipmaps keep its edge.
    for(let j=-GAP;j<h+GAP;j++){
      const jj=Math.min(h-1,Math.max(0,j))
      for(let i=-GAP;i<w+GAP;i++){
        if(j>=0&&j<h&&i>=0&&i<w)continue
        const ii=Math.min(w-1,Math.max(0,i)),from=((r.y+jj)*W+r.x+ii)*2,to=((r.y+j)*W+r.x+i)*2
        data[to]=data[from];data[to+1]=data[from+1]
      }
    }
  }
  changed(page.news,r);touch(page)
  // Half a pixel in from the edge, so the sign's own edge pixels are not mixed with the border. The data's first row is
  // the bottom of the texture (v = 0), so the sign's top is its smaller v.
  const U=PAGE.w,V=PAGE.h
  const uv=[(r.x+.5)/U,(r.y+.5)/V,(r.x+w-.5)/U,(r.y+h-.5)/V]
  // A see-through board is the ink's colour at the letters' soft edges too.
  const inkRgb=rgb(ink)||[1,1,1]
  s={key,page,r,w,h,uv,refs:1,geo:null,solid,back:rgb(back)||inkRgb,ink:inkRgb}
  spots.set(key,s)
  return s
}
export function drop(s){
  if(--s.refs>0)return
  spots.delete(s.key)
  const page=s.page,W=PAGE.w,x0=s.r.x-GAP,y0=s.r.y-GAP
  for(let j=0;j<s.h+2*GAP;j++)page.data.fill(0,((y0+j)*W+x0)*2,((y0+j)*W+x0+s.r.W)*2)
  changed(page.news,s.r) // goes with the page's next sign
  unplace(page.pack,s.r)
  s.geo?.dispose()
  if(page.pack.used)return
  clearTimeout(page.timer)
  pages.splice(pages.indexOf(page),1)
  page.tex.dispose()
  page.tex.image={data:new Uint8Array(2),width:1,height:1} // B1982: 4 MB, whoever still remembers the texture
  for(const m of Object.values(page.mats))m.dispose()
}
// A plane of 1 × 1 showing the spot (PlaneGeometry's corners) in the spot's colours, one for all the signs of a spot.
export function quadOf(s){
  if(s.geo)return s.geo
  const [u0,v0,u1,v1]=s.uv,geo=new T.PlaneGeometry()
  geo.setAttribute('uv',new T.Float32BufferAttribute([u0,v0,u1,v0,u0,v1,u1,v1],2))
  geo.setAttribute('signInk',new T.Float32BufferAttribute([...s.ink,...s.ink,...s.ink,...s.ink],3))
  geo.setAttribute('signBack',new T.Float32BufferAttribute([...s.back,...s.back,...s.back,...s.back],3))
  return s.geo=geo
}
export const materialOf=s=>s.page.mats[s.solid?'solid':'clear']

// A sign or a merged mesh of signs holds its spots; they are given back on dispose (prims-art.js), or when it is
// collected without one. Kept out of userData, which three.js copies as JSON.
const lost=new FinalizationRegistry(list=>list.forEach(drop)),held=new WeakMap()
export function hold(o,list){
  held.set(o,list)
  lost.register(o,list,o)
}
export const spotsOf=o=>held.get(o)
// The spots of a sign that is merged into another mesh, which holds them from then on.
export function take(o){
  const list=held.get(o)||[]
  lost.unregister(o);held.delete(o)
  return list
}
export function release(o){
  const list=held.get(o)
  if(!list)return
  lost.unregister(o);held.delete(o)
  list.forEach(drop)
}

// The sprites' canvases, shared by equal sprites: key → {tex, refs}.
const sprites=new Map()
export function spriteTexture(key,w,h,draw){
  let s=sprites.get(key)
  if(!s){
    const c=paper(w,h),paint=()=>draw(c.getContext('2d'),w,h)
    paint()
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;brief([tex],paint) // B1982
    s={key,tex,refs:0};sprites.set(key,s)
  }
  s.refs++
  return s
}
export function dropSprite(s){
  if(--s.refs>0)return
  sprites.delete(s.key);s.tex.dispose()
}
const spriteLost=new FinalizationRegistry(dropSprite),sprited=new WeakMap()
export function holdSprite(o,s){sprited.set(o,s);spriteLost.register(o,s,o)}
export function releaseSprite(o){
  const s=sprited.get(o)
  if(!s)return false
  spriteLost.unregister(o);sprited.delete(o);dropSprite(s)
  return true
}

// For the debug numbers and the tests: the pages, how full, how many spots and sprites.
export const atlasInfo=()=>({pages:pages.length,fill:pages.map(p=>+fill(p.pack).toFixed(2)),spots:spots.size,sprites:sprites.size,
  refs:[...spots.values()].reduce((a,s)=>a+s.refs,0)})
