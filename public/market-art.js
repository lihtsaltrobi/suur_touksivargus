// B1688: how the Christmas market is drawn. Its models come from Blender (tools/blender/market.py, models/market.glb) and
// are fetched when a tile with the open market is built, never before. The whole market is joined into a few meshes: what
// casts a shadow, the small things that do not, the people at the counters, the lamps, and one sheet over the ground. None of
// the lamps is a real light: what a lamp under an eave lights is worked out once for each corner and glows by the hour
// (marketLight), and the sheet on the ground carries the trodden snow and the pools of light in one small picture.
import {T} from './art.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {decal} from './road-layers.js'
import {late} from './build-steps.js'
import {strings,poles,huts,stage,carousel,train,tables,square,local} from './market-layout.js'

// ---- The file: {model: {parts: [[look, corners of its triangles]], bulbs: [[x,y,z]], steam: [[x,y,z]]}}, or null.
let file=null,models
export const loaded=()=>models
export function fetchModels(){
  return file??=(async()=>{
    try{
      const url=new URL('./models/market.glb',import.meta.url);let data
      if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises');const b=await readFile(url);data=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
      else{const r=await fetch(url);if(!r.ok)throw Error('http '+r.status);data=await r.arrayBuffer()}
      const {scene}=await new GLTFLoader().parseAsync(data,''),out={}
      scene.updateMatrixWorld(true)
      scene.traverse(m=>{
        if(!m.isMesh)return
        const cut=m.name.lastIndexOf('_'),name=m.name.slice(0,cut),look=m.name.slice(cut+1),g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry).applyMatrix4(m.matrixWorld),p=g.attributes.position.array
        const o=out[name]??={parts:[],bulbs:[],steam:[]}
        if(look==='bulb'||look==='steam')for(let i=0;i<p.length;i+=9)o[look==='bulb'?'bulbs':'steam'].push([(p[i]+p[i+3]+p[i+6])/3,(p[i+1]+p[i+4]+p[i+7])/3,(p[i+2]+p[i+5]+p[i+8])/3])
        else o.parts.push([look,p])
      })
      models=out
    }catch(e){console.warn('The Christmas market (market.glb) did not load, plain huts stand in:',e?.message||e);models=null}
    return models
  })()
}

// ---- The looks: colour, and how much of itself it gives off at night (a lantern, a flame).
export const looks={plank:0xb87a3f,plank2:0xa56a33,trim:0x5b3820,roof:0x6e382c,roof2:0x5d2e26,snow:0xf0f5fd,inside:0xd9a25c,counter:0xcf9a5b,fir:0x1f5a37,fir2:0x2b6e42,
  red:0xc3272f,white:0xfbf5e8,gold:0xf0b83c,copper:0xb8662f,orange:0xff8a1f,brown:0x8f4f22,dark:0x23272f,blue:0x1f59a8,blue2:0x17427f,grey:0x8b919a,green:0x3a8a48,
  cream:0xf6e6c4,glass:0x2b4766,wool:0xe9e2d4,purple:0x7d3f86,iron:0x3a3f47,glow:0xffd98a,flame:0xffc04a}
const own={glow:1,flame:1}
// The boards of a hut by its wood: honey, dark red, green, dark brown.
export const woods=[[0xb87a3f,0xa56a33],[0x9c3430,0x862a29],[0x3f7350,0x356445],[0x8a5a34,0x7a4d2b]]
const colour=new T.Color(),linear=hex=>{colour.set(hex);return [colour.r,colour.g,colour.b]}
const known=Object.fromEntries(Object.entries(looks).map(([k,v])=>[k,linear(v)])),boards=woods.map(w=>w.map(linear))

// ---- What all of it shares: the hour's light (0..1), the time in seconds, the carousel's turn and place.
export const shared={level:{value:0},time:{value:0},turn:{value:0},hub:{value:new T.Vector3()}}
// The lamps burn by day too, but give their light from dusk on. night: 1 - clock.js daylightAt.
export const marketLight=night=>.14+.86*Math.max(0,Math.min(1,night*1.25))
export const warm=[1,.53,.17]
const f=v=>v.toFixed(3),GLSL=`uniform float mLevel,mTime,mTurn;uniform vec3 mHub;
vec3 mSpin(vec3 p,float on){if(on<.5)return p;float s=sin(mTurn),c=cos(mTurn);vec2 q=p.xz-mHub.xz;return vec3(mHub.x+c*q.x+s*q.y,p.y,mHub.z-s*q.x+c*q.y);}
`
const uniforms=s=>Object.assign(s.uniforms,{mLevel:shared.level,mTime:shared.time,mTurn:shared.turn,mHub:shared.hub})
// tint: the colour (the root of its linear value, so that dark ones keep their steps in a byte) and the lamplight on it;
// act: turns with the carousel, sways (a person's height over the feet), its own moment, gives off light itself.
const solid=new T.MeshStandardMaterial({flatShading:true,roughness:.86});solid.name='Jõuluturg'
solid.onBeforeCompile=s=>{
  uniforms(s)
  s.vertexShader='attribute vec4 tint,act;varying vec4 vTint;varying float vOwn;\n'+GLSL+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vTint=vec4(tint.rgb*tint.rgb,tint.a);vOwn=act.w;transformed=mSpin(transformed,act.x);
if(act.x>.5)transformed.y+=act.y*.16*sin(mTurn*3.+act.z*6.283);
else if(act.y>0.){float w=act.z*6.283,h=act.y*2.;transformed.x+=h*.022*sin(mTime*.8+w)+h*h*.008*sin(mTime*2.1+w*3.);transformed.z+=h*.018*cos(mTime*.63+w*2.);}`)
  s.fragmentShader='varying vec4 vTint;varying float vOwn;uniform float mLevel;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vTint.rgb;')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=mLevel*vTint.rgb*(vTint.a*vec3(${warm.map(f).join(',')})*2.1+vOwn*vec3(1.5,1.2,.8));`)
}
solid.customProgramCacheKey=()=>'b1688-solid'

// ---- Joining: a pot takes triangles in the frame of the market (the square's middle at its ground).
export function pot(){return {at:[],tint:[],act:[],n:0}}
const chunk=(p,n)=>{const c={p:new Float32Array(n*3),t:new Uint8Array(n*4),a:new Uint8Array(n*4)};p.at.push(c.p);p.tint.push(c.t);p.act.push(c.a);p.n+=n;return c}
const byte=v=>v<=0?0:v>=1?255:Math.round(v*255)
// B1982: the numbers of a corner live in a function without steps: in one with them each was a new object, 110 kB a frame.
const v=new Float64Array(9)
// The triangles of src from i up to end, the first corner of them the k-th of out; the next one's place.
function some(out,src,i,end,k,look,r,g,b,s,c,place,o){
  for(;i<end;i+=9){
    if(o.reach&&Math.abs(Math.round((src[i]+src[i+3]+src[i+6])/1.65))*.55>o.reach)continue
    for(let j=0;j<9;j++)v[j]=src[i+j]
    if(o.back)for(let j=2;j<9;j+=3)v[j]+=o.back
    let nx=(v[4]-v[1])*(v[8]-v[2])-(v[5]-v[2])*(v[7]-v[1]),ny=(v[5]-v[2])*(v[6]-v[0])-(v[3]-v[0])*(v[8]-v[2]),nz=(v[3]-v[0])*(v[7]-v[1])-(v[4]-v[1])*(v[6]-v[0]);const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l
    for(let j=0;j<9;j+=3,k++){
      const x=v[j],y=v[j+1],z=v[j+2]
      out.p[k*3]=place.x+x*c+z*s;out.p[k*3+1]=place.y+y;out.p[k*3+2]=place.z-x*s+z*c
      let lamp=0
      if(o.light)for(const q of o.light){const dx=q[0]-x,dy=q[1]-y,dz=q[2]-z,d2=dx*dx+dy*dy+dz*dz+.12,d=Math.sqrt(d2);lamp+=q[3]*Math.max(0,(dx*nx+dy*ny+dz*nz)/d*.8+.2)/d2}
      out.t[k*4]=byte(r);out.t[k*4+1]=byte(g);out.t[k*4+2]=byte(b);out.t[k*4+3]=byte(1-Math.exp(-lamp))
      out.a[k*4]=o.spin?255:0;out.a[k*4+1]=o.bob&&y>.45&&y<2&&Math.hypot(x,z)>.8?255:0;out.a[k*4+2]=o.bob?byte((Math.round(Math.atan2(z,x)/Math.PI*5)+5)*.37%1):0;out.a[k*4+3]=own[look]?255:0
    }
  }
  return k
}
// place: {x,y,z,a}; o.light: lamps [x,y,z,strength] in the model's own frame; o.wood; o.spin; o.reach: heaps of goods further
// out than this are left out, o.back moves them; o.only(look) picks parts; o.recolour(look) gives other colours.
// B1732: as steps of the tile build: the tree, the stage and the wires took 10 to 25 ms each in one frame.
export function* put(into,parts,place,o={}){
  const s=Math.sin(place.a||0),c=Math.cos(place.a||0)
  for(const [look,src] of parts){
    if(o.only&&!o.only(look))continue
    const w=look==='plank'?0:look==='plank2'?1:-1,rgb=o.recolour?.(look)??(w>=0?boards[o.wood||0][w]:known[look]);if(!rgb)continue
    let n=src.length/3
    if(o.reach){n=0;for(let i=0;i<src.length;i+=9)if(Math.abs(Math.round((src[i]+src[i+3]+src[i+6])/1.65))*.55<=o.reach)n+=3}
    if(!n)continue
    const out=chunk(into,n),r=Math.sqrt(rgb[0]),g=Math.sqrt(rgb[1]),b=Math.sqrt(rgb[2]);let k=0
    for(let i=0;i<src.length;i+=288){
      if(late())yield
      k=some(out,src,i,Math.min(i+288,src.length),k,look,r,g,b,s,c,place,o)
    }
  }
}
// A person's own baked triangles (prims-art.js bakedGeometry): geometry, where, the lamp that lights the face.
export function putFigure(into,geo,place,phase,light=0){
  const p=geo.attributes.position.array,q=geo.attributes.color.array,n=p.length/3,out=chunk(into,n),s=Math.sin(place.a),c=Math.cos(place.a)
  for(let k=0;k<n;k++){
    const x=p[k*3],y=p[k*3+1],z=p[k*3+2]
    out.p[k*3]=place.x+x*c+z*s;out.p[k*3+1]=place.y+y;out.p[k*3+2]=place.z-x*s+z*c
    for(let j=0;j<3;j++)out.t[k*4+j]=byte(Math.sqrt(q[k*3+j]%2))
    out.t[k*4+3]=byte(light*(z<.02?1:.35)*(.55+.45*Math.min(1,y/1.4)));out.a[k*4+1]=byte(y/2);out.a[k*4+2]=byte(phase)
  }
  return n
}
function* join(list,n,size,Kind){const a=new Kind(n*size);let i=0;for(const q of list){if(late())yield;a.set(q,i);i+=q.length}return a}
// What geometry.computeBoundingSphere() makes of the corners p, in steps.
export function* sphere(p){
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity,far=0
  for(let i=0;i<p.length;i+=3){
    if(i%3072===0&&late())yield
    const x=p[i],y=p[i+1],z=p[i+2]
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z
  }
  const x=(x0+x1)*.5,y=(y0+y1)*.5,z=(z0+z1)*.5
  for(let i=0;i<p.length;i+=3){
    if(i%3072===0&&late())yield
    const u=x-p[i],v=y-p[i+1],w=z-p[i+2],d=u*u+v*v+w*w
    if(d>far)far=d
  }
  return new T.Sphere(new T.Vector3(x,y,z),Math.sqrt(far))
}
export function* mesh(from,name,casts){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(yield* join(from.at,from.n,3,Float32Array),3))
  geo.setAttribute('tint',new T.BufferAttribute(yield* join(from.tint,from.n,4,Uint8Array),4,true));geo.setAttribute('act',new T.BufferAttribute(yield* join(from.act,from.n,4,Uint8Array),4,true))
  geo.boundingSphere=yield* sphere(geo.attributes.position.array);from.at=from.tint=from.act=null
  const m=new T.Mesh(geo,solid);m.name=name;m.castShadow=casts;m.receiveShadow=true;m.userData.tileGeometry=true
  return m
}

// ---- The lamps and the steam: squares that face the camera, all in one mesh. A lamp is a small bright disc with a soft
// glow round it, never smaller than about a pixel, so the strings do not flicker from afar; premultiplied, so the disc covers and
// the glow adds. kind 0 a lamp, 1 steam.
const spark=new T.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor});spark.name='Jõulutuled'
spark.onBeforeCompile=s=>{
  uniforms(s)
  s.vertexShader='attribute vec4 spot;attribute vec2 more;varying vec2 vAt;varying vec3 vHow;\n'+GLSL+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vec3 mAt=mSpin(position,more.x);float mAge=fract(mTime*.32+spot.w);if(spot.z>.5){mAt.y+=mAge*.75;mAt.x+=.08*sin(mTime*.9+spot.w*9.+mAge*3.);}
vec4 mView=modelViewMatrix*vec4(mAt,1.);float mFar=max(.1,-mView.z);
float mSize=spot.z>.5?.07+.2*mAge:more.y*(.075+.075*mLevel)*smoothstep(-.6,2.4,mFar),mLeast=mFar*2.4/(projectionMatrix[1][1]*600.);
float mShown=max(mSize,mLeast);
vec3 mOut=vec3(spot.xy*mShown,spot.z>.5?0.:.04);
transformed=mAt+vec3(dot(modelViewMatrix[0].xyz,mOut),dot(modelViewMatrix[1].xyz,mOut),dot(modelViewMatrix[2].xyz,mOut));
vAt=spot.xy;vHow=vec3(spot.z,spot.z>.5?mAge:mix(min(1.,mSize/mShown),1.,.35)*(.9+.1*sin(mTime*2.3+spot.w*40.)),1.-smoothstep(220.,420.,mFar));`)
  s.fragmentShader='varying vec2 vAt;varying vec3 vHow;uniform float mLevel;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float mR=length(vAt);if(mR>1.||vHow.z<=0.)discard;
if(vHow.x>.5){float a=(1.-mR)*(1.-mR)*.5*min(1.,vHow.y*5.)*(1.-vHow.y)*vHow.z;diffuseColor=vec4(mix(vec3(.95),vec3(.62,.5,.4),mLevel)*a,a);}
else{float disc=1.-smoothstep(.22,.42-.08*mLevel,mR),ring=(1.-mR)*(1.-mR);
vec3 c=mix(vec3(1.,.66,.22),vec3(1.,.8,.4),mLevel)*disc+vec3(1.,.42,.1)*ring*.5*mLevel;diffuseColor=vec4(c*vHow.y*vHow.z,disc*vHow.z*mix(.9,1.,mLevel));}`)
}
spark.customProgramCacheKey=()=>'b1688-spark'
export function sparks(lamps,steam,name){
  const n=lamps.length+steam.length,at=new Float32Array(n*12),spot=new Int8Array(n*16),more=new Uint8Array(n*16),index=new Uint32Array(n*6),corner=[[-1,-1],[1,-1],[1,1],[-1,1]]
  ;[...lamps,...steam].forEach((q,i)=>{
    const seed=((i*37)%101)/101
    corner.forEach(([u,v],j)=>{const k=i*4+j;at.set([q[0],q[1],q[2]],k*3);spot.set([u*127,v*127,i<lamps.length?0:127,Math.round(seed*127)],k*4);more.set([q[4]?255:0,Math.round((q[3]||1)*127),0,0],k*4)})
    index.set([0,1,2,0,2,3].map(j=>i*4+j),i*6)
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(at,3));geo.setAttribute('spot',new T.BufferAttribute(spot,4,true));geo.setAttribute('more',new T.BufferAttribute(more,4,true));geo.setIndex(new T.BufferAttribute(index,1))
  geo.computeBoundingSphere();geo.boundingSphere.radius+=1
  const m=new T.Mesh(geo,spark);m.name=name;m.renderOrder=3;m.userData.tileGeometry=true;m.userData.lamps=lamps.length
  return m
}

// ---- The sheet on the ground. field(): what lies where, pure: for each texel how trodden the snow is, how much lamplight
// falls on it, and how much of the sheet shows (none at its edges). The two footpaths and the way by the town hall are trodden.
export const sheet={x0:588,z0:90,w:66,d:54,step:.25,mesh:1.1}
const trails=[[[624.3,85.6],[592.6,149.4]],[[624.3,85.6],[656.3,155.4]],[[596,129],[610.7,140.3],[628.9,145.7]],[[620.5,106.4],[633,106.4]],[[604,120],[597,133]]]
const noise=(x,z)=>{const h=(i,j)=>{const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s)},i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b}
export function* field(){
  const W=Math.round(sheet.w/sheet.step),D=Math.round(sheet.d/sheet.step),trod=new Float32Array(W*D),lamp=new Float32Array(W*D),near=new Float32Array(W*D),data=new Uint8Array(W*D*4)
  const over=(x,z,r,fn)=>{const X=(x-sheet.x0)/sheet.step,Z=(z-sheet.z0)/sheet.step,q=r/sheet.step
    for(let j=Math.max(0,Math.floor(Z-q));j<=Math.min(D-1,Z+q);j++)for(let i=Math.max(0,Math.floor(X-q));i<=Math.min(W-1,X+q);i++){const u=(i+.5-X)*sheet.step,v=(j+.5-Z)*sheet.step,d=Math.hypot(u,v);if(d<r)fn(j*W+i,d,u,v)}}
  const soft=(d,r)=>{const t=1-d/r;return t*t*(3-2*t)}
  const tread=(x,z,r,s)=>over(x,z,r,(k,d)=>{trod[k]=Math.max(trod[k],s*soft(d,r))}),shine=(x,z,h,s,r=9)=>over(x,z,r,(k,d)=>{lamp[k]+=s*h*h/(h*h+d*d)*soft(d,r)})
  const around=(x,z,r)=>over(x,z,r,(k,d)=>{near[k]=Math.max(near[k],Math.min(1,(1-d/r)*2.2))})
  for(const h of huts){
    const s=Math.sin(h.a),c=Math.cos(h.a),p=local(h,0,-h.d/2-.7)
    tread(p.x,p.z,3.6,1);tread(h.x,h.z,3.4,.8);around(h.x,h.z,9)
    // The lamp under the eave lights the ground before the counter; behind and beside the hut falls only a little.
    over(p.x,p.z,7,(k,d,u,v)=>{const out=-(u*s+v*c);lamp[k]+=1.15*soft(d,7)*2.6/(2.6+d*d)*(out>-.9?1:.22)})
    yield
  }
  for(let a=0;a<6.28;a+=.35)for(const r of [4,6.3])tread(square.x+Math.sin(a)*r,square.z+Math.cos(a)*r,3,.85)
  for(const l of trails)for(let i=1;i<l.length;i++){const [a,b]=l[i-1],[c,d]=l[i],n=Math.ceil(Math.hypot(c-a,d-b)/.8);for(let k=0;k<=n;k++){if(late())yield;tread(a+(c-a)*k/n,b+(d-b)*k/n,2.3,.95)}}
  yield
  shine(square.x,square.z,3,.75,11);around(square.x,square.z,13)
  shine(carousel.x,carousel.z,2.6,1,8);around(carousel.x,carousel.z,9);tread(carousel.x,carousel.z,6,.7)
  const st=local(stage,0,-stage.d/2-1.6);shine(st.x,st.z,3,1.1,9);tread(st.x,st.z,5,1);around(stage.x,stage.z,10)
  for(const v of train){shine(v.x,v.z,1.6,.7,5);tread(v.x,v.z,4,.7);around(v.x,v.z,6);if(late())yield}
  for(const [x,z] of tables)tread(x,z,2.2,1)
  yield
  for(const [a,b] of strings){const p=poles[a],q=b==='T'?[square.x,square.z]:poles[b],n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/2);for(let k=0;k<=n;k++){if(late())yield;shine(p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n,3,.14,7)}}
  yield
  for(let j=0;j<D;j++)for(let i=0;i<W;i++){
    if(i%32===0&&late())yield
    const k=j*W+i,x=sheet.x0+i*sheet.step,z=sheet.z0+j*sheet.step,grain=noise(x*.8,z*.8)*.55+noise(x*2.6,z*2.6)*.45,edge=Math.min(i,j,W-1-i,D-1-j)*sheet.step
    data[k*4]=byte(Math.max(trod[k],near[k]*.42)*(.5+.75*grain));data[k*4+1]=byte((1-Math.exp(-lamp[k]))*(.88+.24*grain));data[k*4+2]=byte(near[k]*Math.min(1,edge/4));data[k*4+3]=byte(noise(x*4.1,z*4.1))
  }
  return {W,D,data}
}
const ground=winter=>{
  const m=new T.MeshStandardMaterial({roughness:.95,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:decal});m.name='Jõuluturu maa'
  m.onBeforeCompile=s=>{
    uniforms(s)
    s.fragmentShader='uniform float mLevel;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec4 mSpot=texture2D(map,vMapUv);
float mWorn=smoothstep(.08,.6,mSpot.r),mStone=smoothstep(.45,.85,mSpot.r+.4*(mSpot.a-.5));
vec2 mP=vMapUv*vec2(${sheet.w}.,${sheet.d}.)*4.2;mP.x+=.5*mod(floor(mP.y),2.);vec2 mQ=abs(fract(mP)-.5);
float mWide=max(fwidth(mP.x),fwidth(mP.y)),mJoint=smoothstep(.36,.47,max(mQ.x,mQ.y))*(1.-smoothstep(.15,.6,mWide));
mStone=clamp(mStone+mWorn*(.32*(fract(sin(dot(floor(mP),vec2(12.99,78.23)))*43758.5)-.35)*(1.-smoothstep(.15,.6,mWide))),0.,1.);
diffuseColor.rgb=${winter?'mix(mix(vec3(.85,.89,.95),vec3(.56,.55,.56),mWorn),vec3(.25,.24,.25),mStone*.7)':'mix(vec3(.4,.39,.37),vec3(.3,.29,.28),mSpot.a)'};diffuseColor.rgb*=1.-.3*mJoint*mWorn*mStone;diffuseColor.a*=mSpot.b;`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=mLevel*diffuseColor.rgb*mSpot.g*vec3(${warm.map(f).join(',')})*1.9;`)
  }
  m.customProgramCacheKey=()=>'b1688-ground'+(winter?1:0)
  return m
}
export function sheetMesh({W,D,data},height,base,winter){
  const map=new T.DataTexture(data,W,D,T.RGBAFormat);map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true
  const nx=Math.round(sheet.w/sheet.mesh),nz=Math.round(sheet.d/sheet.mesh),geo=new T.PlaneGeometry(sheet.w,sheet.d,nx,nz).rotateX(-Math.PI/2),p=geo.attributes.position,uv=geo.attributes.uv,cx=sheet.x0+sheet.w/2,cz=sheet.z0+sheet.d/2
  for(let i=0;i<p.count;i++){
    const x=cx+p.getX(i),z=cz+p.getZ(i);p.setXYZ(i,x-square.x,height(x,z)-base+.09,z-square.z);uv.setXY(i,(x-sheet.x0)/sheet.w,(z-sheet.z0)/sheet.d)
  }
  geo.computeVertexNormals();geo.computeBoundingSphere()
  const mat=ground(winter);mat.map=map
  const m=new T.Mesh(geo,mat);m.name='Jõuluturu maa';m.receiveShadow=true;m.renderOrder=2;m.userData.own=true
  return m
}
