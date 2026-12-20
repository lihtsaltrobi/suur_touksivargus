// B1262 (M202): lights mirrored in the wet road (wet-reflect-rules.js has the numbers). night.js and lamps.js hand in
// the street lamps and the lamps of everything that drives as they draw them (glint()); the lights at the junctions,
// the lit adverts, shop doors and petrol stations come from their tiles. Each leaves a streak of its colour on the road
// between it and the camera, where its mirror image is seen, drawn out towards the viewer. One instanced mesh, one draw
// call; its shader fades a streak with the same wet and dry spots as the road (wet-rules.js, B1244), breaks it up
// while it rains, and fogs it. Dry roads, snow and the minigames have none.
// By day the wet road's own shader mirrors the sky and the street's walls faintly (wet.js); built here is how much of
// the street round the camera is walled in by houses.
import {T,litLevel} from './art.js'
import {registerEffects} from './effect-view.js'
import {decal,lift} from './road-layers.js'
import {wet} from './wet.js'
import {glsl as wetGlsl} from './wet-rules.js'
import {glsl,mirror,streak,worth,pick,facing,lobe,daylit,REACH,CAP} from './wet-reflect-rules.js'
import {daylightAt} from './clock.js'
import {today} from './weather.js'
import {soaked} from './grip-rules.js'
import {windows} from './lit-windows.js'
import {signalLamps} from './jams-art.js'
import {kinds} from './ad-sites-rules.js'
import {fronts} from './shop-art.js'
import {paving} from './surface.js'
import {loose} from './road-surface.js'
import {G,onFrame,onSetup,testApi,p,w,town,scene,camera} from './game.js'

// The lights handed in this frame: x, y, z, the ground under it (NaN: unknown), r, g, b.
const MOST=640,given=new Float32Array(MOST*7)
let n=0,on=false
// A light at (x,y,z) of colour c times k, over ground (the road under it, if known), for this frame's reflections.
export function glint(x,y,z,ground,c,k){
  if(!on||n>=MOST||k<.02)return
  const cam=camera.position
  if(Math.abs(x-cam.x)>REACH||Math.abs(z-cam.z)>REACH)return
  const i=n++*7
  given[i]=x;given[i+1]=y;given[i+2]=z;given[i+3]=ground??NaN;given[i+4]=c.r*k;given[i+5]=c.g*k;given[i+6]=c.b*k
}

// The ground's height, asked once per metre square and kept a while (town.height is slow).
const heights=new Map()
let heightsAt=0
function ground(x,z,near){
  const key=Math.round(x)*1e6+Math.round(z)
  let h=heights.get(key)
  if(h===undefined){h=town.height(x,z,near);heights.set(key,h)}
  return h
}
// Whether the ground is paved there (surface.js), asked once per 4 m square: grass, gravel and dirt mirror nothing.
const paved=new Map()
function hard(x,z){
  const key=Math.round(x/4)*1e6+Math.round(z/4)
  let v=paved.get(key)
  if(v===undefined){const kind=paving(x,z);v=!!kind&&!loose(kind);paved.set(key,v)}
  return v
}

const uniforms={
  ...T.UniformsUtils.clone(T.UniformsLib.fog),
  uWet:wet.state,uLobe:{value:lobe(0)},uRain:{value:0},uTime:{value:0}
}
const material=new T.ShaderMaterial({
  uniforms,fog:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:decal,
  vertexShader:`attribute vec4 shape;
    varying vec2 vUv;varying vec4 vShape;varying vec3 vColor,vWorld;varying float vWidth;
    #include <fog_pars_vertex>
    void main(){
      vUv=uv;vShape=shape;vWidth=length(instanceMatrix[0].xyz);
      #ifdef USE_INSTANCING_COLOR
      vColor=instanceColor;
      #else
      vColor=vec3(1.);
      #endif
      vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);vWorld=world.xyz;
      vec4 mvPosition=viewMatrix*world;
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader:`uniform vec2 uWet;uniform float uLobe,uRain,uTime;
    varying vec2 vUv;varying vec4 vShape;varying vec3 vColor,vWorld;varying float vWidth;
    #include <fog_pars_fragment>
    ${wetGlsl}
    ${glsl}
    void main(){
      // vShape: the streak's near and far end, the camera's height, the mirror point (metres along the ground).
      float dist=mix(vShape.x,vShape.y,vUv.y),x=(vUv.x-.5)*vWidth,spread=reflectHalf(dist,uLobe),ripple=1.;
      // The rain's rings break the film: the streak shimmers in bands across it and wavers sideways.
      if(uRain>.01){
        float n=wetValue(vec2(dist*1.9-uTime*2.3,x*.5+vWorld.x*.05)),m=wetValue(vec2(dist*.35+uTime*.7,vWorld.z*.05));
        ripple=mix(1.,.2+1.6*n*n,.85*uRain);x+=(m-.5)*spread*1.2*uRain;
      }
      float along=reflectLobe(dist,vShape.z,vShape.w,uLobe),across=x/spread;
      float k=exp(-2.*along*along-2.*across*across)*ripple*reflectFresnel(atan(vShape.z,dist));
      // Where the road has dried (B1244's spots, the sun drying the high ones first) there is no mirror.
      k*=wetLocal(uWet.x,wetSpot(wetNoise(vWorld.xz,length(fwidth(vWorld.xz))),uWet.y,0.));
      k*=smoothstep(0.,.12,vUv.y)*smoothstep(1.,.88,vUv.y)*smoothstep(.5,.35,abs(vUv.x-.5));
      #ifdef USE_FOG
      #ifdef FOG_EXP2
      k*=exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
      #else
      k*=1.-smoothstep(fogNear,fogFar,vFogDepth);
      #endif
      #endif
      gl_FragColor=vec4(vColor*k,1.);
      #include <colorspace_fragment>
    }`
})
let mesh=null,shape=null
onSetup(()=>{
  const most=CAP
  mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,most)
  shape=new T.InstancedBufferAttribute(new Float32Array(most*4),4).setUsage(T.DynamicDrawUsage)
  mesh.geometry.setAttribute('shape',shape)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,new T.Color(0));mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=3;mesh.name='Peegeldused';mesh.visible=false
  registerEffects(mesh,shape) // drops the streaks outside the view (effect-view.js)
  scene.add(mesh)
})

// What stands still in the tiles near the camera: the lights at the junctions, the adverts, the shop doors and the
// petrol stations. Their places are worked out once per thing.
const placed=new WeakMap(),m4=new T.Matrix4(),v3=new T.Vector3()
const advert=new T.Color(.78,.84,1),shop=new T.Color(1,.8,.56),canopy=new T.Color(.92,.96,1),paint=new T.Color()
function lampsOf(arm){
  let q=placed.get(arm)
  if(q)return q
  const {mesh:lamps,at}=arm.lamps
  if(!lamps.parent)return null
  lamps.updateWorldMatrix(true,false)
  q=[]
  for(let k=0;k<3;k++){lamps.getMatrixAt(at+k,m4);v3.setFromMatrixPosition(m4).applyMatrix4(lamps.matrixWorld);q.push(v3.x,v3.y,v3.z)}
  q.ground=q[1]-3.37 // the lamps hang 3.37 m and lower over the pole's foot (jams-art.js)
  placed.set(arm,q);return q
}
// An advert site's middle and ground, and its day and night glow (ads.js, ad-sites-rules.js kinds).
function advertOf(s){
  let q=placed.get(s)
  if(q)return q
  const K=s.f||kinds[s.kind],g=s.y0??s.y
  if(!K||!Number.isFinite(g))return null
  const y=s.f?s.y+K.y:s.kind==='gable'?s.y+s.h/2:s.kind==='blade'?g+s.y+K.h/2:s.kind==='shelter'?g+1.4:g+(K.y??1)+(K.h??1)/2
  q={x:s.x,y,z:s.z,ground:s.kind==='gable'?s.ground??g:g,glow:K.glow||[0,.5],big:s.kind==='screen'||!!s.f?.over}
  placed.set(s,q);return q
}
// How bright each kind is against its light's colour (k), tuned against the street lamps (night.js).
const AD=.5,DOOR=.55,FORECOURT=.75,SIGNAL=.9
function standing(cam){
  const lit=litLevel.value,shops=windows.shop.value
  for(const t of town.tiles.values()){
    if(Math.abs(t.x-cam.x)>REACH+170||Math.abs(t.z-cam.z)>REACH+170)continue
    for(const s of t.signals||[])for(const arm of s.arms){
      if(!arm.lamps||!arm.pole||!arm.shown)continue
      const on=signalLamps.lit[arm.shown]
      if(!on||!(on[0]||on[1]||on[2]))continue
      const q=lampsOf(arm)
      if(!q)continue
      const k=SIGNAL*facing(arm.pole.a,cam.x-q[0],cam.z-q[2])
      for(let j=0;j<3;j++)if(on[j])glint(q[j*3],q[j*3+1],q[j*3+2],q.ground,signalLamps.colours[j],k)
    }
    if(lit>.01||shops>.01){
      for(const s of t.ads||[]){
        const q=advertOf(s)
        if(q)glint(q.x,q.y,q.z,q.ground,advert,AD*(q.glow[0]+(q.glow[1]-q.glow[0])*lit))
      }
      for(const f of t.forecourts||[])glint(f.x,f.y+(f.roof?4.8:2.6),f.z,f.y,canopy,FORECOURT*lit)
      for(const d of t.doors||[])if(!d.info)glint(d.x,d.y+2.8,d.z,d.y,shop,DOOR*shops)
    }
  }
  if(shops>.01)for(const f of Object.values(fronts))if(Number.isFinite(f.y))glint(f.x,f.y+2.4,f.z,f.y,shop,DOOR*shops)
}

// How much of the street round the camera is walled in by houses (0..1): the wet road mirrors their walls (wet.js).
let builtAt=-1
function walled(cam){
  let walls=0
  for(const t of town.tiles.values()){
    if(Math.abs(t.x-cam.x)>200||Math.abs(t.z-cam.z)>200)continue
    for(const b of t.solids)if(b.line&&b.maxX>cam.x-40&&b.minX<cam.x+40&&b.maxZ>cam.z-40&&b.minZ<cam.z+40)walls++
  }
  return Math.min(1,walls/8)
}

// Each frame's streaks, best first; the objects are kept and reused.
const pool=[],live=[]
let shown=0,handed=0,wanted=0
function lay(cam,wetNow,rain){
  live.length=0
  for(let i=0;i<n;i++){
    const j=i*7,x=given[j],y=given[j+1],z=given[j+2]
    let g=given[j+3]
    if(!(g===g))g=ground(x,z,y-2)
    const m=mirror(cam.x,cam.y,cam.z,x,y,z,g),s=streak(m,wetNow,rain)
    if(!s||!hard(m.x,m.z))continue
    const r=given[j+4],gg=given[j+5],b=given[j+6],v=worth(s.gain,Math.max(r,gg,b),s.a)
    if(v<.004)continue
    const o=pool[live.length]||(pool[live.length]={})
    Object.assign(o,{x,z,g,r,gg,b,s,m,worth:v});live.push(o)
  }
  wanted=live.length
  pick(live,CAP)
  const e=mesh.instanceMatrix.array,a=shape.array
  for(let i=0;i<live.length;i++){
    const {x,z,g,r,gg,b,s,m}=live[i],dx=x-cam.x,dz=z-cam.z,l=Math.hypot(dx,dz)||1,u=dx/l,v=dz/l
    // From the near end to the far one along the line from the camera to the light's foot, on the road there.
    const nx=cam.x+u*s.near,nz=cam.z+v*s.near,fx=cam.x+u*s.far,fz=cam.z+v*s.far
    const ny=ground(nx,nz,g+1)+lift.symbol+.04,fy=ground(fx,fz,g+1)+lift.symbol+.04
    // Columns: across (width), along (near to far), up; the middle.
    const k=i*16
    e[k]=-v*s.width;e[k+1]=0;e[k+2]=u*s.width;e[k+3]=0
    e[k+4]=fx-nx;e[k+5]=fy-ny;e[k+6]=fz-nz;e[k+7]=0
    e[k+8]=0;e[k+9]=1;e[k+10]=0;e[k+11]=0
    e[k+12]=(nx+fx)/2;e[k+13]=(ny+fy)/2;e[k+14]=(nz+fz)/2;e[k+15]=1
    a[i*4]=s.near;a[i*4+1]=s.far;a[i*4+2]=m.hc;a[i*4+3]=s.at
    mesh.setColorAt(i,paint.setRGB(r*s.gain,gg*s.gain,b*s.gain))
  }
  return live.length
}
// After the street lamps (night.js 504) and the cars' lamps (lamps.js 505) handed theirs in, and puddle.js (506) set
// the wetness.
onFrame(507,()=>{
  if(!mesh)return
  const city=!w.game&&p.room==='city',wetNow=wet.state.value.x*wet.gloss.value.x,cam=camera.position
  shown=0
  // Real seconds: the game's own stand still in a frozen or paused world.
  const now=performance.now()/1000
  if(city&&now-builtAt>1){builtAt=now;wet.built.value=walled(cam)}
  if(city&&on&&wetNow>.01){
    standing(cam)
    handed=n
    const rain=Math.min(1,today.rain/soaked)
    uniforms.uLobe.value=lobe(rain);uniforms.uRain.value=rain;uniforms.uTime.value=G.elapsed
    if(now-heightsAt>5||heights.size>30000){heightsAt=now;heights.clear();paved.clear()}
    shown=lay(cam,Math.min(1,wetNow*3)*daylit(daylightAt(G.minutes)),rain)
  }
  mesh.count=shown;mesh.visible=shown>0
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;shape.needsUpdate=true
  for(const attr of [mesh.instanceMatrix,mesh.instanceColor,shape]){attr.clearUpdateRanges();if(shown)attr.addUpdateRange(0,shown*attr.itemSize)}
  // The next frame's lights are handed in only while there is a wet road to mirror them.
  n=0;on=city&&wetNow>.01
})
testApi({reflections:{get shown(){return mesh?.count||0},get handed(){return handed},get wanted(){return wanted},get built(){return wet.built.value}}})
