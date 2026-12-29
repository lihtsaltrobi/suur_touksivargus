// B1262 (M202): lights mirrored in the wet road (wet-reflect-rules.js has the numbers). night.js and lamps.js hand in
// the street lamps and the lamps of everything that drives as they draw them (glint()); the lights at the junctions,
// the lit adverts, shop doors and petrol stations come from their tiles. Each leaves a streak of its colour on the road
// between it and the camera, where its mirror image is seen, drawn out towards the viewer. One instanced mesh, one draw
// call; its shader fades a streak with the same wet and dry spots as the road (wet-rules.js, B1244), breaks it up
// while it rains, and fogs it. Dry roads, snow and the minigames have none.
// B1642: each surface mirrors in its own way (wet-reflect-rules.js SURFACE): the streak takes its length, width and
// strength from what its mirror point lies on, and each pixel of it is dimmed to what lies under that pixel (the
// street's carriageway, red cycle lane, pavement or snow, from the street nearest the mirror point), so an asphalt
// streak does not run on over the pavement's snow. B1641: it lies on the ground row by row (ROWS), not as one flat
// quad floating over a sagging road in front of the buses and cars.
// By day the wet road's own shader mirrors the sky and the street's walls faintly (wet.js); built here is how much of
// the street round the camera is walled in by houses.
import {T,litLevel} from './art.js'
import {registerEffects,seen} from './effect-view.js'
import {decal,lift} from './road-layers.js'
import {wet} from './wet.js'
import {glsl as wetGlsl} from './wet-rules.js'
import {glsl,mirror,streak,worth,pick,facing,strength,street,part,rises,nearHalf,farHalf,pack,tame,SURFACE,ROWS,REACH,CAP} from './wet-reflect-rules.js'
import {memo} from './ground-memo.js'
import {daylightAt} from './clock.js'
import {today} from './weather.js'
import {soaked} from './grip-rules.js'
import {windows} from './lit-windows.js'
import {signalLamps} from './jams-art.js'
import {kinds} from './ad-sites-rules.js'
import {fronts} from './shop-art.js'
import {cover} from './winter.js'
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

// The ground's height, asked once per metre square and kept a while (town.height is slow). B1982: ground-memo.js, not a Map
// forgotten as a whole every 5 s.
let clock=0
const heights=memo(8,4,(x,z,near)=>town.height(x,z,near)),ground=(x,z,near)=>heights(Math.round(x),Math.round(z),clock,x,z,near)
// B1642: the street there (wet-reflect-rules.js street: its line, half width and code), asked once per 4 m square;
// null off the streets and on gravel, dirt and grass, which mirror nothing. The office plaza is asphalt (surface.js).
const PLAZA={nx:1,nz:0,c:0,hw:1e5,code:0}
const tileAt=(x,z)=>{for(const t of town.tiles.values())if(Math.abs(t.x-x)<=150&&Math.abs(t.z-z)<=150)return t}
const paved=memo(7,4,(x,z)=>Math.hypot(x,z)<36?PLAZA:street(tileAt(x,z)?.ways,x,z)),streetAt=(x,z)=>paved(Math.round(x/4),Math.round(z/4),clock,x,z)

const uniforms={
  ...T.UniformsUtils.clone(T.UniformsLib.fog),
  uWet:wet.state,uSnow:cover.snow,uRain:{value:0},uTime:{value:0}
}
const material=new T.ShaderMaterial({
  uniforms,fog:true,transparent:true,depthWrite:false,side:T.DoubleSide,
  // B1742: laid on as a second light is on a photograph (a + b - ab), not added: over white paint, a lit pavement or
  // another streak it comes near full but never burns out.
  blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcColorFactor,
  // B1641: a factor of -4 pulled it 4 pixels' depth slope nearer, through the foot of whatever stands on the road;
  // laid on the ground row by row it needs only one.
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:decal,
  vertexShader:`attribute vec4 shape,form,street,nearer,farther,rise0,rise1;
    varying vec2 vUv;varying vec4 vShape,vForm,vStreet,vNearer,vFarther;varying vec3 vColor,vWorld;varying float vWidth;
    #include <fog_pars_vertex>
    ${glsl}
    void main(){
      vUv=uv;vShape=shape;vForm=form;vStreet=street;vNearer=nearer;vFarther=farther;vWidth=length(instanceMatrix[0].xyz);
      #ifdef USE_INSTANCING_COLOR
      vColor=instanceColor;
      #else
      vColor=vec3(1.);
      #endif
      vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
      // Row edge 1..${ROWS-1} rises (or sinks) onto the ground there; the ends lie on it already.
      float row=floor(uv.y*${ROWS}.+.5);
      world.y+=dot(rise0,vec4(equal(vec4(row),vec4(1,2,3,4))))+dot(rise1,vec4(equal(vec4(row),vec4(5,6,7,8))));
      vWorld=world.xyz;
      vec4 mvPosition=viewMatrix*world;
      gl_Position=projectionMatrix*mvPosition;
      // B1742: the depth of a point a little higher, so that the road's own bends do not cut it (reflectRaise).
      vec4 over=projectionMatrix*viewMatrix*vec4(world.x,world.y+reflectRaise(mix(shape.x,shape.y,uv.y)),world.z,1.);
      if(over.w>.1&&gl_Position.w>.1)gl_Position.z=over.z/over.w*gl_Position.w;
      #include <fog_vertex>
    }`,
  fragmentShader:`uniform vec2 uWet;uniform float uSnow,uRain,uTime;
    varying vec2 vUv;varying vec4 vShape,vForm,vStreet,vNearer,vFarther;varying vec3 vColor,vWorld;varying float vWidth;
    #include <fog_pars_fragment>
    ${wetGlsl}
    ${glsl}
    void main(){
      // vShape: the streak's near and far end, the camera's height, the mirror point (metres along the ground).
      // vForm: its along and spread (its mirror point's surface), that surface's gain; vStreet: the
      // street's line (across = vStreet.xy·xz - vStreet.z), its half width and code (pack); vNearer, vFarther: the
      // streets' under its two halves.
      float dist=mix(vShape.x,vShape.y,vUv.y),x=(vUv.x-.5)*vWidth,spread=reflectHalf(dist,vForm.y),ripple=1.;
      // The rain's rings break the film: the streak shimmers in bands across it and wavers sideways.
      if(uRain>.01){
        float n=wetValue(vec2(dist*1.9-uTime*2.3,x*.5+vWorld.x*.05)),m=wetValue(vec2(dist*.35+uTime*.7,vWorld.z*.05));
        ripple=mix(1.,.3+.9*n*n,.85*uRain);x+=(m-.5)*spread*1.2*uRain;
      }
      float along=reflectLobe(dist,vShape.z,vShape.w,vForm.x),across=x/spread;
      float k=exp(-2.*along*along-2.*across*across)*reflectEnd(along)*ripple*reflectFresnel(atan(vShape.z,dist));
      // No brighter than its mirror point's surface gives, dimmer where this pixel lies on a rougher one or snow.
      float soft=.12+.6*length(fwidth(vWorld.xz));
      float under=max(reflectOn(vWorld.xz,vStreet,uSnow,soft),max(reflectOn(vWorld.xz,vNearer,uSnow,soft),reflectOn(vWorld.xz,vFarther,uSnow,soft)));
      k*=min(1.,under/vForm.z);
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
let mesh=null,layer=null,shape=null,forms=null,streets=null,nearer=null,farther=null,rise0=null,rise1=null,extra=[]
onSetup(()=>{
  const most=CAP,vec4=()=>new T.InstancedBufferAttribute(new Float32Array(most*4),4).setUsage(T.DynamicDrawUsage)
  mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1,1,ROWS),material,most)
  shape=vec4();forms=vec4();streets=vec4();nearer=vec4();farther=vec4();rise0=vec4();rise1=vec4();extra=[shape,forms,streets,nearer,farther,rise0,rise1]
  mesh.geometry.setAttribute('shape',shape);mesh.geometry.setAttribute('form',forms);mesh.geometry.setAttribute('street',streets)
  mesh.geometry.setAttribute('nearer',nearer);mesh.geometry.setAttribute('farther',farther)
  mesh.geometry.setAttribute('rise0',rise0);mesh.geometry.setAttribute('rise1',rise1)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,new T.Color(0));mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=3;mesh.name='Peegeldused';mesh.visible=false
  layer=registerEffects(mesh,...extra) // drops the streaks outside the view (effect-view.js)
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
// B1982: those that can be within REACH before the camera has gone STRAY metres, looked up anew twice a second or once there are
// others: every tile's signals, adverts and doors were gone through for every picture, and few were near.
const STRAY=12,arms=[],lights=[] // arms: of the junctions; lights: {kind, x, y, z, ground, c its colour, glow [by day, by night]}
let aboutAt=-1,aboutOf=-1,camX=NaN,camZ=NaN
const ADVERT=0,YARD=1,SHOP=2
function about(cam,now){
  let n=(town.ground||0)*7
  for(const t of town.tiles.values())n+=(t.signals?.length||0)+(t.ads?.length||0)+(t.forecourts?.length||0)+(t.doors?.length||0)
  if(n===aboutOf&&now>=aboutAt&&now<aboutAt+.5&&Math.abs(cam.x-camX)<STRAY&&Math.abs(cam.z-camZ)<STRAY)return
  aboutOf=n;aboutAt=now;camX=cam.x;camZ=cam.z;arms.length=lights.length=0
  const far=REACH+STRAY,near=(x,z)=>Math.abs(x-cam.x)<=far&&Math.abs(z-cam.z)<=far,add=(kind,x,y,z,ground,c,glow)=>{if(near(x,z))lights.push({kind,x,y,z,ground,c,glow})}
  for(const t of town.tiles.values()){
    if(Math.abs(t.x-cam.x)>REACH+170+STRAY||Math.abs(t.z-cam.z)>REACH+170+STRAY)continue
    for(const s of t.signals||[])for(const arm of s.arms){const q=arm.lamps&&lampsOf(arm);if(!q||near(q[0],q[2]))arms.push(arm)}
    for(const s of t.ads||[]){const q=advertOf(s);if(q)add(ADVERT,q.x,q.y,q.z,q.ground,advert,q.glow)}
    for(const f of t.forecourts||[])add(YARD,f.x,f.y+(f.roof?4.8:2.6),f.z,f.y,canopy)
    for(const d of t.doors||[])if(!d.info)add(SHOP,d.x,d.y+2.8,d.z,d.y,shop)
  }
  for(const f of Object.values(fronts))if(Number.isFinite(f.y))add(SHOP,f.x,f.y+2.4,f.z,f.y,shop)
}
function standing(cam,now){
  const lit=litLevel.value,shops=windows.shop.value
  about(cam,now)
  for(let i=0;i<arms.length;i++){
    const arm=arms[i]
    if(!arm.lamps||!arm.pole||!arm.shown||arm.thing?.was)continue // B1808: a knocked down light shines nowhere
    const on=signalLamps.lit[arm.shown]
    if(!on||!(on[0]||on[1]||on[2]))continue
    const q=lampsOf(arm)
    if(!q)continue
    const k=SIGNAL*facing(arm.pole.a,cam.x-q[0],cam.z-q[2])
    for(let j=0;j<3;j++)if(on[j])glint(q[j*3],q[j*3+1],q[j*3+2],q.ground,signalLamps.colours[j],k)
  }
  if(!(lit>.01||shops>.01))return
  for(let i=0;i<lights.length;i++){const {kind,x,y,z,ground,c,glow}=lights[i];glint(x,y,z,ground,c,kind===ADVERT?AD*(glow[0]+(glow[1]-glow[0])*lit):kind===YARD?FORECOURT*lit:DOOR*shops)}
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
const heightsOf=[]
// A street's line into attribute a at i.
function put(a,i,st){a[i*4]=st.nx;a[i*4+1]=st.nz;a[i*4+2]=st.c;a[i*4+3]=pack(st.hw,st.code)}
function lay(cam,wetNow,rain){
  live.length=0
  const snow=cover.snow.value
  for(let i=0;i<n;i++){
    const j=i*7,x=given[j],y=given[j+1],z=given[j+2],away=(x-cam.x)*(x-cam.x)+(z-cam.z)*(z-cam.z)
    if(away>=REACH*REACH)continue // B1982: streak() has none for it: before the ground and the street there are asked
    let g=given[j+3]
    if(!(g===g))g=ground(x,z,y-2)
    const m=mirror(cam.x,cam.y,cam.z,x,y,z,g),st=m&&streetAt(m.x,m.z)
    if(!st)continue
    const s=streak(m,wetNow,rain,part(st.nx*m.x+st.nz*m.z-st.c,st.hw,st.code,snow))
    if(!s)continue
    const own=tame(Math.max(given[j+4],given[j+5],given[j+6])),r=given[j+4]*own,gg=given[j+5]*own,b=given[j+6]*own,v=worth(s.gain,Math.max(r,gg,b),s.a)
    if(v<.004)continue
    const o=pool[live.length]??={x:.5,z:.5,g:.5,r:.5,gg:.5,b:.5,s:null,m:null,st:null,worth:.5}
    o.x=x;o.z=z;o.g=g;o.r=r;o.gg=gg;o.b=b;o.s=s;o.m=m;o.st=st;o.worth=v;live.push(o)
  }
  wanted=live.length
  pick(live,CAP);eye.x=cam.x;eye.z=cam.z
  return live.length
}
// B1982: the streaks themselves, once the view is known (effect-view.js): the ground under each is asked in a dozen places, and of the
// streaks three in four lie outside the picture. The camera's place is that of lay().
const eye={x:0,z:0}
function draw(view){
  const cam=eye
  let i=0
  const e=mesh.instanceMatrix.array,a=shape.array,fa=forms.array,sa=streets.array,r0=rise0.array,r1=rise1.array
  for(let o=0;o<live.length;o++){
    const {x,z,g,r,gg,b,s,m,st}=live[o],dx=x-cam.x,dz=z-cam.z,l=Math.hypot(dx,dz)||1,u=dx/l,v=dz/l
    // From the near end to the far one along the line from the camera to the light's foot, on the road there.
    const nx=cam.x+u*s.near,nz=cam.z+v*s.near,fx=cam.x+u*s.far,fz=cam.z+v*s.far
    const ny=ground(nx,nz,g+1)+lift.symbol+.04,fy=ground(fx,fz,g+1)+lift.symbol+.04
    if(!seen(view,(nx+fx)/2,(ny+fy)/2,(nz+fz)/2,(v*s.width)**2+(u*s.width)**2+(fx-nx)**2+(fy-ny)**2+(fz-nz)**2))continue
    // Columns: across (width), along (near to far), up; the middle.
    const k=i*16
    e[k]=-v*s.width;e[k+1]=0;e[k+2]=u*s.width;e[k+3]=0
    e[k+4]=fx-nx;e[k+5]=fy-ny;e[k+6]=fz-nz;e[k+7]=0
    e[k+8]=0;e[k+9]=1;e[k+10]=0;e[k+11]=0
    e[k+12]=(nx+fx)/2;e[k+13]=(ny+fy)/2;e[k+14]=(nz+fz)/2;e[k+15]=1
    a[i*4]=s.near;a[i*4+1]=s.far;a[i*4+2]=m.hc;a[i*4+3]=s.at
    fa[i*4]=s.along;fa[i*4+1]=s.spread;fa[i*4+2]=SURFACE[s.surface].gain
    const h0=nearHalf(s),h1=farHalf(s)
    put(sa,i,st);put(nearer.array,i,streetAt(cam.x+u*h0,cam.z+v*h0)||st);put(farther.array,i,streetAt(cam.x+u*h1,cam.z+v*h1)||st)
    // The ground under each inner row edge, on the line from the near end to the far one.
    for(let q=1;q<ROWS;q++){const t=q/ROWS,hx=nx+(fx-nx)*t,hz=nz+(fz-nz)*t;heightsOf[q-1]=ground(hx,hz,g+1)+lift.symbol+.04}
    const up=rises(ny,fy,heightsOf)
    r0[i*4]=up[0];r0[i*4+1]=up[1];r0[i*4+2]=up[2];r0[i*4+3]=up[3];r1[i*4]=up[4];r1[i*4+1]=up[5];r1[i*4+2]=up[6];r1[i*4+3]=0
    mesh.setColorAt(i++,paint.setRGB(r*s.gain,gg*s.gain,b*s.gain))
  }
  return i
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
    standing(cam,now)
    handed=n
    const rain=Math.min(1,today.rain/soaked)
    uniforms.uRain.value=rain;uniforms.uTime.value=G.elapsed
    clock=now
    shown=lay(cam,strength(wetNow,daylightAt(G.minutes)),rain) // B1641: a gentler curve (wet-reflect-rules.js)
  }
  mesh.count=shown;mesh.visible=shown>0;layer.fill=shown?draw:null
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
  for(const attr of extra)attr.needsUpdate=true
  for(const attr of [mesh.instanceMatrix,mesh.instanceColor,...extra]){attr.clearUpdateRanges();if(shown)attr.addUpdateRange(0,shown*attr.itemSize)}
  // The next frame's lights are handed in only while there is a wet road to mirror them.
  n=0;on=city&&wetNow>.01
})
testApi({reflections:{get shown(){return mesh?.count||0},get handed(){return handed},get wanted(){return wanted},get built(){return wet.built.value}}})
