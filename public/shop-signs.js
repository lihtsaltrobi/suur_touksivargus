// B1280: the signs of the generic shop fronts (shop-sign-rules.js has the rules). The boards, blades and the pharmacy
// crosses are facade kit boxes (facade-kits.js): no draw call of their own, and a lit board glows by lit-rules.js SIGN.
// The texts (names, the stickers on the glass) are quads of one mesh a tile over one atlas shared by every tile: an
// eight-bit mask, coloured by the quad, faded out by distance in the shader (the stickers early, the names before the
// boards flatten into the wall), AVATUD or SULETUD by the kind's hours (signClock, night.js), and some letters shine
// after dark (litLevel) so the bloom picks them up.
import {T,litLevel} from './art.js'
import {kitLod} from './facade-kits.js'
import {SIGN,KINDS,FADES,atlasLayout,openTable} from './shop-sign-rules.js'
import {signQuads as quadsOf} from './shop-sign-parts.js'
import {late,finish} from './build-steps.js'
export {shopSigns,boxSign} from './shop-sign-parts.js'

// ---- The atlas, drawn once on first use.
// B1982: in steps for the first tile's houses (signAtlas): in one go it held an Xbox for a third of a second. Whoever needs it
// sooner has the rest done at once. A canvas draws what it was told only when it is read, so a lot is read back at its end.
let atlas=null,drawing=null
const atlasOf=()=>atlas||finish(signAtlas())
export function* signAtlas(){
  if(atlas)return
  const job=drawing||=drawAtlas()
  while(!atlas&&!job.next().done)yield
}
function* drawAtlas(){
  const L=atlasLayout(),W=L.width,H=L.height,c=document.createElement('canvas');c.width=W;c.height=H
  const g=c.getContext('2d',{willReadFrequently:true}),widths=new Map()
  g.fillStyle='#000';g.fillRect(0,0,W,H)
  g.fillStyle='#fff';g.strokeStyle='#fff';g.textAlign='center';g.textBaseline='middle'
  let n=0
  for(const [t,s] of L.at){
    if(++n%16===0){g.getImageData(0,0,1,1);if(late())yield}
    const cx=s.x+s.w/2,cy=s.y+s.h/2
    if(s.text){
      g.font='bold 44px Arial, Helvetica, sans-serif'
      const m=Math.min(s.w-16,g.measureText(t).width)
      g.fillText(t,cx,cy+2,s.w-16)
      widths.set(t,(m+14)/s.h)
    }else if(t==='#white')g.fillRect(s.x,s.y,s.w,s.h)
    else if(t==='#disc'){
      // A sale burst: a star of sixteen points.
      g.beginPath()
      for(let k=0;k<32;k++){const a=k*Math.PI/16,r=k%2?52:62;g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}
      g.fill()
    }else if(t==='#card'){
      // A bank card: its outline, the stripe and the chip, no scheme's mark.
      g.lineWidth=8;g.beginPath();g.roundRect(s.x+10,s.y+26,108,76,10);g.stroke()
      g.fillRect(s.x+10,s.y+40,108,14);g.fillRect(s.x+24,s.y+64,24,18)
    }else if(t==='#cross'){g.fillRect(cx-20,s.y+8,40,112);g.fillRect(s.x+8,cy-20,112,40)}
    else{
      // The hours: three lines.
      g.font='bold 21px Arial, Helvetica, sans-serif'
      t.split('\n').forEach((line,k)=>g.fillText(line,cx,s.y+30+k*34,s.w-8))
    }
  }
  const data=new Uint8Array(W*H),rows=32
  for(let y=0;y<H;y+=rows){
    const h=Math.min(rows,H-y);reds(g.getImageData(0,y,W,h).data,data,y*W)
    if(late())yield
  }
  c.width=c.height=0 // B1982: 15 MB, kept for nothing
  const tex=new T.DataTexture(data,W,H,T.RedFormat,T.UnsignedByteType)
  tex.unpackAlignment=1;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.anisotropy=4;tex.needsUpdate=true
  atlas={tex,widths}
}
function reds(img,data,at){for(let i=0,n=img.length/4;i<n;i++)data[at+i]=img[i*4]}
// Whether each kind is open now (shop-sign-rules.js openTable), for the AVATUD and SULETUD stickers.
const open={value:new Array(KINDS.length).fill(1)}
let clockKey=''
export function signClock(minutes,day){
  const key=Math.floor(minutes)+'/'+day
  if(key===clockKey)return
  clockKey=key;openTable(minutes,day,open.value)
}
const f=v=>v.toFixed(1)
let material=null
function materialOf(){
  if(material)return material
  const {tex}=atlasOf()
  const m=new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.6,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4})
  // The distances each kind of text fades between (shop-sign-rules.js SIGN.fade), scaled with the kits' range.
  const fades=FADES.map(k=>`vec2(${SIGN.fade[k].map(f).join(',')})`)
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uSignAtlas:{value:tex},litLevel,uKitLod:kitLod,uOpen:open})
    s.vertexShader=`attribute vec2 signUv;attribute vec4 signInfo;attribute vec3 signAt;uniform vec2 uKitLod;uniform float uOpen[${KINDS.length}];
varying vec2 vSignUv;varying float vSignFade;varying float vSignGlow;\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vSignUv=signUv;vSignGlow=signInfo.x;
float signD=distance((modelMatrix*vec4(signAt,1.)).xyz,cameraPosition);
vec2 signF=(signInfo.y<.5?${fades[0]}:signInfo.y<1.5?${fades[1]}:signInfo.y<2.5?${fades[2]}:${fades[3]})*(uKitLod.y/115.);
float signT=clamp((signD-signF.x)/max(signF.y-signF.x,1.),0.,1.);
vSignFade=1.-signT*signT*(3.-2.*signT);
float signOpen=uOpen[int(signInfo.w+.5)];
if(signInfo.z>.5&&signInfo.z<1.5)vSignFade*=step(.5,signOpen);
if(signInfo.z>1.5)vSignFade*=1.-step(.5,signOpen);
if(vSignFade<=.001)transformed=vec3(0.);`)
    s.fragmentShader='uniform sampler2D uSignAtlas;uniform float litLevel;varying vec2 vSignUv;varying float vSignFade;varying float vSignGlow;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
diffuseColor.a*=texture2D(uSignAtlas,vSignUv).r*vSignFade;
if(diffuseColor.a<.02)discard;`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=diffuseColor.rgb*litLevel*vSignGlow;`)
  }
  m.customProgramCacheKey=()=>'b1280'
  return material=m
}

// The widths of the texts over their heights, for whoever places them without a canvas (a tile worker).
export const signRatios=()=>atlasOf().widths
// The quads of one tile (shop-sign-parts.js) with their mesh.
export function signQuads(){
  return Object.defineProperties(quadsOf(signRatios),Object.getOwnPropertyDescriptors({
    // One mesh for the tile; the quads near a spot kept free at street level (city.js keep) are left out, as the
    // kits' low parts are.
    finish(root,keep){finish(this.meshes(root,keep))},
    *meshes(root,keep=[]){ // B1982: in steps
      const {count:n,list,lists:{pos,nor,uv,col,info,at}}=this
      if(!n)return
      const rows=[]
      for(let q=0;q<n;q++){
        const i=q*12
        if(keep.some(([x,z,r=0])=>Math.hypot(at[i]-x,at[i+2]-z)<r+1.2))continue
        rows.push(q)
      }
      if(!rows.length)return
      if(late())yield
      const pick=(list,k)=>{const out=new Float32Array(rows.length*4*k);rows.forEach((q,j)=>out.set(list.slice(q*4*k,(q+1)*4*k),j*4*k));return out}
      const geo=new T.BufferGeometry(),idx=[]
      rows.forEach((q,j)=>{const b=j*4;idx.push(b,b+2,b+1,b+1,b+2,b+3)})
      geo.setIndex(idx)
      geo.setAttribute('position',new T.BufferAttribute(pick(pos,3),3))
      if(late())yield
      geo.setAttribute('normal',new T.BufferAttribute(pick(nor,3),3))
      geo.setAttribute('signUv',new T.BufferAttribute(pick(uv,2),2))
      if(late())yield
      geo.setAttribute('color',new T.BufferAttribute(pick(col,3),3))
      geo.setAttribute('signInfo',new T.BufferAttribute(pick(info,4),4))
      if(late())yield
      geo.setAttribute('signAt',new T.BufferAttribute(pick(at,3),3))
      geo.computeBoundingSphere()
      const mesh=new T.Mesh(geo,materialOf())
      mesh.receiveShadow=true;mesh.castShadow=false
      mesh.userData.tileGeometry=true;mesh.userData.signs=list;mesh.name='shop signs'
      root.add(mesh)
    }
  }))
}
