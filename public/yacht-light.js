// B2187: the yacht after dark. Its lamps stand in one list; what they give is worked out once into a small picture of the ship (seen
// from above, a strip for each floor: the cabins, the main deck, the upper deck), walls and doors and all, and the ship's own paint
// reads it, as the homes and the Viru Gate do it: no light of the scene, and it costs the same however many lamps there are. Whoever
// stands aboard is lit by the nearest few of them as beside a street lamp (night.js asks G.shipLamps). On the water lie a glow round
// the hull and a streak for each lit thing, drawn out towards the camera. All of it comes on with the city's lamps (litLevel).
import {T,litLevel,group} from './art.js'
import {parts,level as L,tub,half} from './yacht-rules.js'
import {shine} from './car-shine.js'

// ---- The lamps: [x, y, z, reach (m), strength, colour, whether it is a panel in a ceiling].
const warm=[1,.72,.42],soft=[1,.8,.55],aqua=[.35,.9,1]
const both=(x,...more)=>[[x,...more],[-x,...more]]
export const lamps=[
  ...[[-1.8,-9.5],[1.2,-9.5],[-1.8,1.5],[1,1.5],[-1.8,5],[1,5],[-1.8,-4.6]].map(([x,z])=>[x,L.upper-.22,z,6.5,.47,warm,true]),
  [0,L.roof-.22,-5,6,.62,warm,true],[0,L.roof-.22,-7.6,3.5,.3,soft],
  ...[[-2.4,-10.4],[-2.4,-4.2],[2.4,-9.4],[0,-12],[0,-8],[0,-3.4],[2.7,-3.6]].map(([x,z])=>[x,L.main-.23,z,4.8,.78,warm,true]),[-2.4,L.main-.23,.5,4,.6,warm,true],
  ...[[-3.75,-13],[-3.75,-6],[1.3,-12.7],[-2.7,-13],[-2.7,-6],[2.7,-12.7]].map(([x,z])=>[x,L.lower+.95,z,3.2,.42,warm]), // by the beds
  // Out on the main deck: under the upper deck by the door, along the sides, round the landing pad, before the bow's sunbed.
  ...both(2.6,L.upper-.24,7.8,5.5,.62,warm,true),...[-9.4,-4,0,4.2].flatMap(z=>both(4.45,L.upper-.3,z,3.6,.42,warm)),
  ...[11,14.6,18.4].flatMap(z=>both(4.7,L.main+.9,z,4.4,.4,soft)),...both(2.3,L.main+.8,20.3,4,.35,soft),
  ...[-13,-17,-21].flatMap(z=>both(half(z)-.25,L.main+.8,z,6,.46,soft)),
  // The bathing platform and its stairs.
  ...both(2.6,L.platform+1.6,21,4.6,.6,soft),
  // The upper deck: at the bridge's back wall, along the rail, in the tub.
  ...both(1.7,L.roof-.3,-2.6,5.5,.6,warm,true),...[0,3.4,7.4].flatMap(z=>both(4.7,L.upper+.8,z,3.8,.4,soft)),...both(4.4,L.upper+.8,-6,3.4,.36,soft),
  [tub.x,L.upper+.7,tub.z,2.4,.5,aqua],
].map(([x,y,z,r,k,c,panel])=>({x,y,z,r,k,c,panel:!!panel,floor:y>L.upper?2:y>L.main||z>2.1?1:0}))

// ---- The picture: STEP metres a point, a strip of WIDE points for each floor.
const STEP=.25,X0=-6,Z0=-28,WIDE=48,LONG=224,FLOORS=3,MOST=1.3
const floorsAt=[L.lower,L.main,L.upper]
// What stands in the light's way on a floor: [x0,x1,z0,z1,what gets through].
const walls=floorsAt.map((y,k)=>parts.filter(b=>(b.kind==='house'||b.kind==='inner'||b.kind==='hull')&&b.base<=y+.1&&b.top>y+1.5).map(b=>[b.x-b.w/2,b.x+b.w/2,b.z-b.d/2,b.z+b.d/2,b.kind==='house'&&Math.max(b.w,b.d)>1.6?.6:0]))
export function through(k,ax,az,bx,bz){ // how much of the light gets from a to b
  let share=1
  const dx=bx-ax,dz=bz-az
  for(const [x0,x1,z0,z1,q] of walls[k]){
    let t0=0,t1=1
    for(const [o,d,lo,hi] of [[ax,dx,x0,x1],[az,dz,z0,z1]]){
      if(Math.abs(d)<1e-6){if(o<lo||o>hi){t1=-1;break}continue}
      const u=(lo-o)/d,v=(hi-o)/d;t0=Math.max(t0,Math.min(u,v));t1=Math.min(t1,Math.max(u,v))
    }
    if(t0<t1&&(share*=q)<.01)return 0
  }
  return share
}
export function picture(){
  const out=new Uint8Array(WIDE*FLOORS*LONG*4),sum=new Float32Array(WIDE*FLOORS*LONG*3)
  for(const l of lamps){
    const k=l.floor,i0=Math.max(0,Math.floor((l.x-l.r-X0)/STEP)),i1=Math.min(WIDE-1,Math.ceil((l.x+l.r-X0)/STEP)),j0=Math.max(0,Math.floor((l.z-l.r-Z0)/STEP)),j1=Math.min(LONG-1,Math.ceil((l.z+l.r-Z0)/STEP))
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const x=X0+(i+.5)*STEP,z=Z0+(j+.5)*STEP,d=Math.hypot(x-l.x,z-l.z);if(d>=l.r)continue
      const v=l.k*(1-(d/l.r)**2)**2*through(k,l.x,l.z,x,z);if(v<.004)continue
      const o=(j*WIDE*FLOORS+k*WIDE+i)*3;sum[o]+=v*l.c[0];sum[o+1]+=v*l.c[1];sum[o+2]+=v*l.c[2]
    }
  }
  // Its square root, so that the faint parts have steps enough.
  for(let i=0,o=0;i<sum.length;i+=3,o+=4){for(let c=0;c<3;c++)out[o+c]=Math.round(255*Math.sqrt(Math.min(1,sum[i+c]/MOST)));out[o+3]=255}
  return out
}
let map=null
const light=()=>{
  if(map)return map
  map=new T.DataTexture(picture(),WIDE*FLOORS,LONG,T.RGBAFormat)
  Object.assign(map,{magFilter:T.LinearFilter,minFilter:T.LinearFilter,generateMipmaps:false,needsUpdate:true});map.clone=()=>map
  return map
}

// ---- The ship's paint. aGlow: how much a face shines by itself after dark (windows, strips, screens).
const n=v=>{const s=String(+v.toFixed(5));return s.includes('.')?s:s+'.'}
export const glsl=`
uniform sampler2D shipLight;uniform float litLevel;varying vec3 vShipAt,vShipUp;varying float vShipGlow;
vec3 shipLit(){
  vec3 q=vShipAt+vShipUp*vec3(.32,.2,.32);
  float below=step(q.y,${n(L.main-.1)}),cabin=below*step(abs(q.x),3.84)*step(-14.05,q.z)*step(q.z,2.05),high=step(${n(L.upper-.1)},q.y);
  float strip=high>.5?2.:cabin>.5?0.:1.,foot=high>.5?${n(L.upper)}:cabin>.5?${n(L.lower)}:q.z>20.7?${n(L.platform)}:${n(L.main)};
  float u=clamp((q.x+${n(-X0)})/${n(STEP*WIDE)},.012,.988);
  vec3 c=texture2D(shipLight,vec2((u+strip)/${n(FLOORS)},(q.z+${n(-Z0)})/${n(STEP*LONG)})).rgb;
  c*=c*${n(MOST)};
  float h=clamp((q.y-foot)/2.6,0.,1.);
  c*=vShipUp.y<-.5?.62:vShipUp.y>.5?1.:.62+.3*h;
  // The hull from outside: washed from the rail down, and by the lamps under the water; the roofs only get what strays.
  float side=below*(1.-cabin)*step(q.z,20.7);
  c=mix(c,vec3(1.,.74,.45)*.5*exp((q.y-3.)*1.15)+vec3(.16,.62,.7)*.42*exp(-max(q.y,0.)*1.5),side);
  return c*(q.y>${n(L.roof-.05)}?.12:1.);
}
`
function lit(m){
  const was=m.onBeforeCompile,key=m.customProgramCacheKey
  m.onBeforeCompile=(s,r)=>{
    was.call(m,s,r);Object.assign(s.uniforms,{shipLight:{value:light()},litLevel})
    s.vertexShader='attribute float aGlow;varying vec3 vShipAt,vShipUp;varying float vShipGlow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvShipAt=position;vShipUp=normal;vShipGlow=aGlow;')
    s.fragmentShader='#define NO_NEAR_LAMPS\n'+glsl+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=litLevel*(diffuseColor.rgb*shipLit()+(vShipGlow>1.5?diffuseColor.rgb*1.5:vShipGlow*vec3(1.,.7,.38)));`)
  }
  m.customProgramCacheKey=()=>key.call(m)+'|b2187'
  return m
}
let paint=null
export const shipPaint=()=>paint??=lit(shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true})))
// Colours no other part of the ship has: what shines by itself, and how much (over 1.5: in its own colour).
export const shiny={pane:0x1c2433,port:0x1c2535,strip:0xcba24d,shade:0xffe6b0,screen:0x2f9fd0,screen2:0x3fbf7f,pad:0xa8ffd8}
const glows=[[shiny.pane,1.45],[shiny.port,1.3],[shiny.strip,.95],[shiny.shade,1.1],[shiny.screen,2],[shiny.screen2,2],[shiny.pad,2]]
// The baked model o (art.js bake) in the ship's paint.
export function paintShip(o){
  const mesh=o.children[0],geo=mesh.geometry
  if(!geo.attributes.aGlow){
    const c=geo.attributes.color.array,out=new Float32Array(c.length/3),q=glows.map(([hex,k])=>[...new T.Color(hex).toArray(),k])
    for(let i=0;i<out.length;i++)for(const [r,g,b,k] of q)if(Math.abs(c[i*3]-r)+Math.abs(c[i*3+1]-g)+Math.abs(c[i*3+2]-b)<2e-5)out[i]=k
    geo.setAttribute('aGlow',new T.BufferAttribute(out,1))
  }
  mesh.material=shipPaint();return o
}

// ---- On the water.
const round=14 // metres of glow round the hull
function pool(){
  // Rings round the hull, each corner with its own light: nothing of it lies inside, where the cabins' floor is lower than the sea.
  const line=[];for(let z=-26;z<20.6;z+=z<-6?1.6:3.3)line.push([half(Math.max(-25.9,z)),z]);line.push([5,20.6],[4.75,20.7],[4.75,23.4],[4.75,26],[2.4,26.05])
  const whole=[...line,...line.toReversed().map(([x,z])=>[-x,z])],n=whole.length,far=[0,1,2.4,4.4,7,10,round],at=[],col=[],ix=[]
  for(let i=0;i<n;i++){
    const [a,b]=whole[(i+n-1)%n],[c,d]=whole[(i+1)%n],l=Math.hypot(c-a,d-b)||1,nx=-(d-b)/l,nz=(c-a)/l,[x,z]=whole[i]
    far.forEach((r,k)=>{
      const e=1-r/round,u=.8*Math.exp(-r/2.6)*e,v=Math.exp(-r/5)*e // greenish blue from the lamps under the water, warm from the decks
      at.push(x-nx*r,0,z-nz*r);col.push(.012*u+.026*v,.085*u+.017*v,.096*u+.009*v)
      if(k){const p=i*far.length+k,q=(i+1)%n*far.length+k;ix.push(p-1,p,q,p-1,q,q-1)}
    })
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(ix)
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false,toneMapped:false}))
  m.position.y=.6;m.renderOrder=2;return m
}
// What leaves a streak: [x, y, z, strength, colour]: both sides' windows and strips, stern and bow.
const strong=[
  ...[-10,-6.5,-3,.5,4].flatMap(z=>both(3.8,4.6,z,1,warm)),...[-6.5,-4].flatMap(z=>both(3.1,7.6,z,.8,warm)),...[-11.5,-5.4,.4,8,14].flatMap(z=>both(5,1.75,z,.55,warm)),
  ...[-20,-15,10,18].flatMap(z=>both(half(z),3.6,z,.5,soft)),[0,4.6,8.3,1,warm],[0,2.4,21,.8,soft],[0,4,-25,.5,soft],
]
const ROWS=9
function streaks(){
  const n=strong.length,at=new Float32Array(n*ROWS*2*3),col=new Float32Array(n*ROWS*2*3),uv=new Float32Array(n*ROWS*2*2),ix=[]
  for(let i=0;i<n;i++)for(let r=0;r<ROWS;r++){
    const v=(i*ROWS+r)*2;uv[v*2]=0;uv[v*2+2]=1
    if(r)ix.push(v-2,v-1,v,v,v-1,v+1)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(at,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('color',new T.BufferAttribute(col,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(ix)
  const line=new Uint8Array(32*4);for(let i=0;i<32;i++){const u=(i+.5)/16-1;line.fill(Math.round(255*Math.exp(-u*u*5)*(1-u*u)),i*4,i*4+3);line[i*4+3]=255}
  const t=new T.DataTexture(line,32,1,T.RGBAFormat);Object.assign(t,{magFilter:T.LinearFilter,minFilter:T.LinearFilter,needsUpdate:true})
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:t,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}))
  m.frustumCulled=false;m.position.y=.45;m.renderOrder=2;return m
}
// eye: the camera in the ship's frame. Each streak lies where the mirror image of its light is seen: at H/(H+h) of the way to the eye.
export function layStreaks(m,eye,t,level){
  const at=m.geometry.attributes.position,col=m.geometry.attributes.color,P=at.array,C=col.array,h=Math.max(.6,eye.y)
  strong.forEach(([x,y,z,k,c],i)=>{
    const dx=eye.x-x,dz=eye.z-z,D=Math.hypot(dx,dz)||1,ux=dx/D,uz=dz/D,mid=D*y/(y+h),from=mid*.25,to=Math.min(D*.97,mid*1.75)
    const faint=k*level*.11*Math.min(1,D/12)*Math.max(0,1-D/1100)
    for(let r=0;r<ROWS;r++){
      const f=r/(ROWS-1),s=from+(to-from)*f,w=.32+s*.0035,wave=Math.sin(t*1.7+i*2.1+r*1.9)*(.1+s*.0012),e=Math.sin(Math.PI*f)**1.3*faint*(.72+.28*Math.sin(t*2.6+i*1.3+r*2.7))
      for(const q of [0,1]){
        const o=((i*ROWS+r)*2+q)*3,g=(q?1:-1)*w+wave
        P[o]=x+ux*s-uz*g;P[o+1]=0;P[o+2]=z+uz*s+ux*g;C[o]=c[0]*e;C[o+1]=c[1]*e;C[o+2]=c[2]*e
      }
    }
  })
  at.needsUpdate=col.needsUpdate=true
}
export function waterLight(root){
  const g=group(root),a=pool(),b=streaks();g.add(a,b);g.name='Jahi valgus vees';g.visible=false
  return {
    tick(eye,t){
      const k=litLevel.value;g.visible=k>.02;if(!g.visible)return
      a.material.color.setScalar(k);layStreaks(b,eye,t,k)
    },
  }
}
// ---- For whoever stands aboard: the few lamps nearest to a place on the ship, those of its own floor.
export const FEW=5
export function nearestLamps(q,out=[]){
  const k=q.y>L.upper-.3?2:q.y>L.main-.5||q.z>20.6?1:0
  out.length=0
  for(const l of lamps)if(l.floor===k&&(l.x-q.x)**2+(l.z-q.z)**2<81&&through(k,l.x,l.z,q.x,q.z)>.3)out.push(l)
  out.sort((a,b)=>(a.x-q.x)**2+(a.z-q.z)**2-(b.x-q.x)**2-(b.z-q.z)**2);out.length=Math.min(out.length,FEW)
  return out
}
