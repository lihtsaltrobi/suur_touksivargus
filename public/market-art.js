// B1688: how the Christmas market is drawn. Its models come from Blender (tools/blender/market.py, models/market.glb) and
// are fetched when a tile with the open market is built, never before. The whole market is joined into a few meshes (their arrays: market-mesh-rules.js, in a tile worker): what
// casts a shadow, the small things that do not, the people at the counters, the lamps, and one sheet over the ground. None of
// the lamps is a real light: what a lamp under an eave lights is worked out once for each corner and glows by the hour
// (marketLight), and the sheet on the ground carries the trodden snow and the pools of light in one small picture.
import {T} from './art.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {decal} from './road-layers.js'
import {late} from './build-steps.js'
import {square} from './market-layout.js'
import {sheet} from './market-mesh-rules.js'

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

// The arrays of one pot (market-mesh-rules.js) as a mesh.
export function mesh({at,tint,act,round:[x,y,z,r]},name,casts){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(at,3));geo.setAttribute('tint',new T.BufferAttribute(tint,4,true));geo.setAttribute('act',new T.BufferAttribute(act,4,true))
  geo.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),r)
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
export function sparks({at,spot,more,index,round:[x,y,z,r],lamps},name){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(at,3));geo.setAttribute('spot',new T.BufferAttribute(spot,4,true));geo.setAttribute('more',new T.BufferAttribute(more,4,true));geo.setIndex(new T.BufferAttribute(index,1))
  geo.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),r+1)
  const m=new T.Mesh(geo,spark);m.name=name;m.renderOrder=3;m.userData.tileGeometry=true;m.userData.lamps=lamps
  return m
}

// ---- The sheet on the ground, with the picture of field() (market-mesh-rules.js).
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
export function* sheetMesh({W,D,data},height,base,winter){
  const map=new T.DataTexture(data,W,D,T.RGBAFormat);map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true
  const nx=Math.round(sheet.w/sheet.mesh),nz=Math.round(sheet.d/sheet.mesh),geo=new T.PlaneGeometry(sheet.w,sheet.d,nx,nz).rotateX(-Math.PI/2),p=geo.attributes.position,uv=geo.attributes.uv,cx=sheet.x0+sheet.w/2,cz=sheet.z0+sheet.d/2
  for(let i=0;i<p.count;i++){
    if(i%16===0&&late())yield
    const x=cx+p.getX(i),z=cz+p.getZ(i);p.setXYZ(i,x-square.x,height(x,z)-base+.09,z-square.z);uv.setXY(i,(x-sheet.x0)/sheet.w,(z-sheet.z0)/sheet.d)
  }
  yield
  geo.computeVertexNormals();geo.computeBoundingSphere()
  const mat=ground(winter);mat.map=map
  const m=new T.Mesh(geo,mat);m.name='Jõuluturu maa';m.receiveShadow=true;m.renderOrder=2;m.userData.own=true
  return m
}
