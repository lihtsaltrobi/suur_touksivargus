// B1280: the signs of the generic shop fronts (shop-sign-rules.js has the rules). The boards, blades and the pharmacy
// crosses are facade kit boxes (facade-kits.js): no draw call of their own, and a lit board glows by lit-rules.js SIGN.
// The texts (names, the stickers on the glass) are quads of one mesh a tile over one atlas shared by every tile: an
// eight-bit mask, coloured by the quad, faded out by distance in the shader (the stickers early, the names before the
// boards flatten into the wall), AVATUD or SULETUD by the kind's hours (signClock, night.js), and some letters shine
// after dark (litLevel) so the bloom picks them up.
import {T,litLevel} from './art.js'
import {kitLod} from './facade-kits.js'
import {SIGN as LIT,LAMP} from './lit-rules.js'
import {keepClear} from './utility-rules.js'
import {sidesOf,fronts} from './facade-details.js'
import {nearestWallPoint,hash} from './facade-kits-rules.js'
import {within} from './roadway.js'
import {frontage} from './addresses.js'
import {SIGN,KINDS,FADES,GLOW,CROSS,planWall,atlasLayout,kindOfPlace,kindIndex,adPierOf,openTable,cornerPlate,PLATE,AWNING,colours,nameOf} from './shop-sign-rules.js'

// ---- The atlas, drawn once on first use.
let atlas=null
function atlasOf(){
  if(atlas)return atlas
  const L=atlasLayout(),W=L.width,H=L.height,c=document.createElement('canvas');c.width=W;c.height=H
  const g=c.getContext('2d',{willReadFrequently:true}),widths=new Map()
  g.fillStyle='#000';g.fillRect(0,0,W,H)
  g.fillStyle='#fff';g.strokeStyle='#fff';g.textAlign='center';g.textBaseline='middle'
  for(const [t,s] of L.at){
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
  const img=g.getImageData(0,0,W,H).data,data=new Uint8Array(W*H)
  for(let i=0;i<W*H;i++)data[i]=img[i*4]
  const tex=new T.DataTexture(data,W,H,T.RedFormat,T.UnsignedByteType)
  tex.unpackAlignment=1;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.anisotropy=4;tex.needsUpdate=true
  atlas={L,tex,ratio:t=>widths.get(t)||4}
  return atlas
}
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

// ---- The quads of one tile.
const linear=new Map(),tone=new T.Color()
const lin=c=>{if(!linear.has(c))linear.set(c,tone.set(c).toArray());return linear.get(c)}
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export function signQuads(){
  const pos=[],nor=[],uv=[],col=[],info=[],at=[],index=[]
  let n=0
  // What each sign is, for night.js, the debug inspector and the screenshots: {x, y, z, nx, nz, kind, text, glow, colour
  // (what it shines with), roof, awning}.
  const list=[]
  return {
    get count(){return n},
    list,
    // A text's width over its height in the atlas.
    ratio:t=>atlasOf().ratio(t),
    // A quad round c=[x, y, z] facing N=[x, y, z] (up is world up), w × h metres, showing cell (a text or a picture of
    // the atlas) in ink; glow: the letters' gain after dark; fade: a FADES kind; mode: 0 always, 1 open, 2 shut; kind.
    quad(c,N,w,h,cell,ink,{glow=0,fade='fascia',mode=0,kind=0}={}){
      const s=atlasOf().L.at.get(cell)
      if(!s)return
      const {width:W,height:H}=atlasOf().L
      // A text shows the middle of its slot, as wide as the quad's shape asks.
      const half=s.text?Math.min(s.w,w/h*s.h)/2:s.w/2,u0=(s.x+s.w/2-half)/W,u1=(s.x+s.w/2+half)/W,v0=s.y/H,v1=(s.y+s.h)/H
      const R=cross3([0,1,0],N),base=pos.length/3,[r,g,b]=lin(ink)
      for(const [a,v,uu,vv] of [[-1,1,u0,v0],[1,1,u1,v0],[-1,-1,u0,v1],[1,-1,u1,v1]]){
        pos.push(c[0]+R[0]*a*w/2,c[1]+v*h/2,c[2]+R[2]*a*w/2)
        nor.push(...N);uv.push(uu,vv);col.push(r,g,b);info.push(glow,FADES.indexOf(fade),mode,kind);at.push(...c)
      }
      index.push(base,base+2,base+1,base+1,base+2,base+3)
      n++
    },
    // One mesh for the tile; the quads near a spot kept free at street level (city.js keep) are left out, as the
    // kits' low parts are.
    finish(root,keep=[]){
      if(!n)return
      const rows=[]
      for(let q=0;q<n;q++){
        const i=q*12
        if(keep.some(([x,z,r=0])=>Math.hypot(at[i]-x,at[i+2]-z)<r+1.2))continue
        rows.push(q)
      }
      if(!rows.length)return
      const pick=(list,k)=>{const out=new Float32Array(rows.length*4*k);rows.forEach((q,j)=>out.set(list.slice(q*4*k,(q+1)*4*k),j*4*k));return out}
      const geo=new T.BufferGeometry(),idx=[]
      rows.forEach((q,j)=>{const b=j*4;idx.push(b,b+2,b+1,b+1,b+2,b+3)})
      geo.setIndex(idx)
      geo.setAttribute('position',new T.BufferAttribute(pick(pos,3),3))
      geo.setAttribute('normal',new T.BufferAttribute(pick(nor,3),3))
      geo.setAttribute('signUv',new T.BufferAttribute(pick(uv,2),2))
      geo.setAttribute('color',new T.BufferAttribute(pick(col,3),3))
      geo.setAttribute('signInfo',new T.BufferAttribute(pick(info,4),4))
      geo.setAttribute('signAt',new T.BufferAttribute(pick(at,3),3))
      geo.computeBoundingSphere()
      const mesh=new T.Mesh(geo,materialOf())
      mesh.receiveShadow=true;mesh.castShadow=false
      mesh.userData.tileGeometry=true;mesh.userData.signs=list;mesh.name='shop signs'
      root.add(mesh)
    }
  }
}

// ---- The signs of one shop house (facades.js add()).
const at2=(s,u,out=0)=>[s.a.x+s.tx*u+s.nx*out,s.a.y+s.tz*u+s.nz*out]
// h: the house as utilities.js takes it ({plain, side, y, floors, rise, top, flat, upper, style, doors, ends, score,
// free}) and edges (the outer walls that have the shop's awning), address (its address row), line (the plan as
// given, for the adverts' blade pier). u: houseUtilities' answer (the walls with what keeps clear on them), or none.
// Returns how many shops got a sign.
export function shopSigns(kits,h,u){
  const {plain,side,y,floors,rise,doors=[],ends=[],free=()=>true}=h
  const sides=u?.sides||sidesOf(plain,side),{front}=fronts(sides,h.score)
  if(!front)return 0
  const S=kits.signs,ratio=S?S.ratio:t=>.62*[...t].length+.25
  const closed=[...plain,plain[0]]
  let cx=0,cz=0
  for(const [x,z] of plain){cx+=x;cz+=z}
  const tags=kits.tags?.(cx/plain.length,cz/plain.length)||[],seed=Math.floor(hash(plain[0][0],plain[0][1],130)*1e4)
  // The corner plate's end of the wall with the house number (as city.js puts it, shop-sign-rules.js cornerPlate).
  let corner=null
  const street=h.address?.[2]
  if(street&&h.address[3]&&kits.names&&floors>=2){
    const plate=frontage(h.line||closed,h.address,kits.names,y),c=plate&&cornerPlate(h.line||closed,plate,street,kits.names,y)
    if(c)corner={x:plate.x-plate.nx*.09,z:plate.z-plate.nz*.09,end:c.end}
  }
  // The mapped shops of the house: where places.js puts their doors (a place's point meets its house).
  const doorsOf=[]
  // B1902: and the shops of the map (their kind as sign), but not one the game has a door for already.
  for(const p of [...kits.places||[],...h.shops||[]]){
    if(Math.abs(p.x-cx/plain.length)>60||Math.abs(p.z-cz/plain.length)>60)continue
    const kind=kindOfPlace(p),door=kind&&nearestWallPoint(closed,p.x,p.z)
    if(p.sign!==undefined&&door&&doorsOf.some(q=>Math.hypot(q.x-door.x,q.z-door.z)<4))continue
    if(door&&(within(closed,p.x,p.z)||door.d<24))doorsOf.push({x:door.x,z:door.z,kind,mapped:p.sign!==undefined})
  }
  let count=0
  for(const s of sides){
    if(!h.edges?.has(s.i)||ends.includes(s.i)||s.len<3.5)continue
    if(s!==front&&!(h.score&&h.score(s)<9))continue
    const n=[s.nx,s.nz],N=[s.nx,0,s.nz],bays=Math.max(1,Math.round(s.len/3.3))
    const storeys=Array.from({length:floors},(_,j)=>({low:j*rise,high:(j+1)*rise,strip:j?h.upper:6,bays}))
    const rects=u?.walls?.get(s)?.rects||keepClear(s.len,{storeys,doors:doors.filter(d=>d.i===s.i),style:h.style})
    // The mapped shops with their door on this wall.
    const places=[]
    for(const d of doorsOf){
      const du=(d.x-s.a.x)*s.tx+(d.z-s.a.y)*s.tz,off=Math.abs((d.x-s.a.x)*s.nx+(d.z-s.a.y)*s.nz)
      if(off<.05&&du>=0&&du<=s.len)places.push({u:du,kind:d.kind,mapped:d.mapped})
    }
    const onWall=corner&&Math.abs((corner.x-s.a.x)*s.nx+(corner.z-s.a.y)*s.nz)<.05&&(corner.x-s.a.x)*s.tx+(corner.z-s.a.y)*s.tz>0&&(corner.x-s.a.x)*s.tx+(corner.z-s.a.y)*s.tz<s.len
    const ae=h.line?adPierOf(s.a.x,s.a.y,s.len,h.style):null
    const plan=planWall({len:s.len,bays,runs:h.edges.get?.(s.i),rise,floors,flat:h.flat,top:h.top-y,rects,seed:seed+s.i*101,tags,places,
      avoid:ae,corners:onWall?[corner.end===0,corner.end===1]:[false,false],roof:h.flat&&s===front},ratio)
    for(const sign of plan){
      const b=sign.board,[x,z]=at2(s,b.u),D=sign.roof?SIGN.roof.depth:b.awning?AWNING.board.depth:SIGN.board.depth
      if(!free(x,z,n))continue
      const lit=sign.glow==='box'?LIT:-1,kind=kindIndex(sign.kind),gain=GLOW[sign.glow].gain
      // The board: over the awning, on its front edge, or standing on the roof edge.
      const out=sign.roof?-D+.03:b.awning?AWNING.board.out:.006
      if(!kits.slab(x,y+b.y+b.h/2,z,n,b.w,b.h,D,sign.paint,{out,lit,low:true}))break
      if(sign.glow==='neon')kits.slab(x,y+b.y+b.h/2,z,n,b.w+.06,b.h+.06,.03,'#2a2e35',{out:out-.005,low:true})
      S?.quad([x+s.nx*(out+D+.012),y+b.y+b.h/2,z+s.nz*(out+D+.012)],N,b.text.w,b.text.h,sign.text,sign.ink,{glow:gain,fade:sign.roof?'roof':'fascia',kind})
      count++
      if(!sign.roof&&sign.unit)h.sold?.(s.i,sign.kind,...at2(s,(sign.unit.u0+sign.unit.u1)/2),(sign.unit.u1-sign.unit.u0)/2) // B1281: its window's goods
      S?.list.push({x:+x.toFixed(2),y:+(y+b.y+b.h/2).toFixed(2),z:+z.toFixed(2),nx:s.nx,nz:s.nz,kind:sign.kind,text:sign.text,glow:sign.glow,colour:sign.glow==='box'?sign.paint:sign.ink,roof:!!sign.roof,awning:!!b.awning,blade:!!sign.blade,cross:sign.cross?(sign.blade?'blade':sign.flat?'flat':'none'):'',stickers:sign.stickers.length})
      // A pharmacy's cross flat beside its board (on the wall, or standing on the awning with it).
      if(sign.flat){
        const C=SIGN.cross,[qx,qz]=at2(s,sign.flat.u),bar=C.flat*.32,on=sign.flat.awning
        const cy=on?y+rise-AWNING.front-.03+C.flat/2:y+b.y+b.h/2,qo=on?AWNING.board.out:out
        kits.slab(qx,cy,qz,n,bar,C.flat,.08,CROSS,{out:qo,lit:LAMP,low:true})
        kits.slab(qx,cy,qz,n,C.flat,bar,.08,CROSS,{out:qo+.004,lit:LAMP,low:true})
      }
      // A blade sign beside it, or a pharmacy's green cross, out of the wall on a bracket.
      if(sign.blade){
        const B=SIGN.blade,[wx,wz]=at2(s,sign.blade.u),Y=[0,1,0],Z=[-s.nz,0,s.nx],yy=y+sign.blade.y
        const c=k=>[wx+s.nx*k,yy,wz+s.nz*k]
        kits.slab(wx,yy+B.h/2+.03,wz,n,.05,.05,B.out+B.w,'#2b2d31',{low:true,far:.5})
        kits.slab(wx,yy,wz,n,.1,B.h*.7,.03,'#2b2d31',{low:true})
        if(sign.cross){
          const C=SIGN.cross
          kits.solid(c(B.out+C.s/2),N,Y,Z,C.bar,C.s,C.d,CROSS,{lit:LAMP,low:true})
          kits.solid(c(B.out+C.s/2),N,Y,Z,C.s,C.bar,C.d,CROSS,{lit:LAMP,low:true})
        }else{
          kits.solid(c(B.out+B.w/2),N,Y,Z,B.w,B.h,B.d,sign.paint,{lit:sign.glow==='none'?-1:LIT,low:true})
          const r=ratio(sign.word),th=Math.min(.2,(B.w-.12)/r)
          for(const k of [1,-1])S?.quad([wx+s.nx*(B.out+B.w/2)+Z[0]*k*(B.d/2+.01),yy,wz+s.nz*(B.out+B.w/2)+Z[2]*k*(B.d/2+.01)],[Z[0]*k,0,Z[2]*k],th*r,th,sign.word,sign.ink,{glow:gain,fade:'blade',kind})
        }
      }else if(sign.cross&&sign.roof){
        // On a service building's roof: the cross stands beside its letters.
        const C=SIGN.cross,cu=b.u+b.w/2+.25+C.s/2
        if(cu<s.len-.3){
          const [qx,qz]=at2(s,cu)
          kits.slab(qx,y+b.y+C.s/2,qz,n,C.bar,C.s,C.d,CROSS,{out,lit:LAMP,low:true})
          kits.slab(qx,y+b.y+C.s/2,qz,n,C.s,C.bar,C.d,CROSS,{out:out+.005,lit:LAMP,low:true})
        }
      }
      // The stickers on its window.
      for(const t of sign.stickers){
        const [sx,sz]=at2(s,t.u,.012+(t.text?.004:t.cell==='#white'?0:.002))
        let {w,h:hh}=t
        if(t.text){const r=ratio(t.cell);hh=Math.min(hh,w/r);w=hh*r}
        S?.quad([sx,y+t.y,sz],N,w,hh,t.cell,t.ink,{fade:'sticker',mode:t.mode,kind})
      }
    }
  }
  return count
}
// B1786: the wide board over a big shop's glass front (facades.js boxFront) from a to b, its made-up name in big letters.
// y the front's top, room the cladding over it, trade its kind (building-kind-rules.js TRADES), n the wall's normal.
export function boxSign(kits,{a,b,n,y,room,trade='toit',free}){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),h=Math.min(2.4,room-.3),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
  if(!n||h<.6||len<3||free&&!free(x,z,n))return null
  const r=hash(x,z,137),{paint,ink}=colours(trade,'box',r),text=nameOf(trade,hash(x,z,138)),S=kits.signs,D=.22
  if(!kits.slab(x,y+.1+h/2,z,n,len,h,D,paint,{lit:LIT,first:true}))return null
  const ratio=S?S.ratio(text):.62*[...text].length+.25,th=Math.min(h*.7,(len-.6)/ratio)
  S?.quad([x+n[0]*(D+.015),y+.1+h/2,z+n[1]*(D+.015)],[n[0],0,n[1]],th*ratio,th,text,ink,{glow:GLOW.box.gain,fade:'roof',kind:kindIndex(trade)})
  S?.list.push({x:+x.toFixed(2),y:+(y+.1+h/2).toFixed(2),z:+z.toFixed(2),nx:n[0],nz:n[1],kind:trade,text,glow:'box',colour:paint,roof:false,awning:false,blade:false,cross:false})
  return text
}
// The height of a shop house's corner plate over its foot: in the fascia band over the awning.
export const cornerAt=rise=>rise+SIGN.board.lift+PLATE.corner.h/2+.04
