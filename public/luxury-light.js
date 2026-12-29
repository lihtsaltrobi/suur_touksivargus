// B2074: a luxury home after dark, by the yacht's way (B2187, yacht-light.js): what its lamps give is worked out once into a small
// picture of the house seen from above, a strip for each floor, walls and doors and all, and the paint of the house and of the furniture
// in it reads that picture. No light of the scene, and the same cost however many lamps there are. By day the sun and the sky are the
// city's. By day they burn at half, or the ceilings would be brown: no
// light of the sky's comes up from a floor. litLevel brings on the rest with the street's lamps.
import {T,litLevel} from './art.js'
import {homes,toWorld,toHome} from './luxury-rules.js'
import {levelAt} from './luxury-kit.js'

export const colours={warm:[1,.74,.45],soft:[1,.82,.6],aqua:[.3,.85,1],night:[.85,.8,1],gold:[1,.68,.34]}
// How each home is lit by night: the rooms' own light a square, its colour, how far one lamp goes.
const moods={tormilind:{k:.62,c:'soft',r:5.4},pilvepiir:{k:.5,c:'gold',r:5}}
const STEP=.25,WIDE=160,LONG=144,X0=-20,Z0=-18,MOST=1.3
// All the lamps of a house: its own list and those in its rooms' ceilings, one for every four metres or so.
const lists=new Map()
export function lampsOf(h){
  if(lists.has(h.id))return lists.get(h.id)
  const m=moods[h.id],out=h.lamps.map(l=>({...l,c:colours[l.c]}))
  for(const f of h.floors)for(const q of f.zones){
    if(q.high>20)continue
    const n=v=>Math.max(1,Math.round(v/4.2)),nx=n(q.w),nz=n(q.d)
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)out.push({x:q.x+((i+.5)/nx-.5)*q.w,z:q.z+((j+.5)/nz-.5)*q.d,y:f.y+q.high-.04,r:q.high>4?m.r*1.25:m.r,k:q.kind==='garaaž'?m.k*1.25:q.kind==='saun'?m.k*.7:q.high>4?m.k*1.15:m.k,c:q.kind==='garaaž'?colours.soft:colours[m.c],f:f.f,panel:q.kind})
  }
  lists.set(h.id,out);return out
}
const stops=new Map()
const wallsOf=(h,f)=>{const k=h.id+f;if(!stops.has(k)){const y=h.floors[f].y;stops.set(k,h.parts.filter(b=>b.solid&&!b.rail&&b.y0<y+1.4&&b.y1>y+1.5).map(b=>[b.x-b.w/2,b.x+b.w/2,b.z-b.d/2,b.z+b.d/2,b.glass?.72:0]))}return stops.get(k)}
export function through(h,f,ax,az,bx,bz){
  let share=1
  const dx=bx-ax,dz=bz-az
  for(const [x0,x1,z0,z1,q] of wallsOf(h,f)){
    let t0=0,t1=1
    for(const [o,d,lo,hi] of [[ax,dx,x0,x1],[az,dz,z0,z1]]){
      if(Math.abs(d)<1e-6){if(o<lo||o>hi){t1=-1;break}continue}
      const u=(lo-o)/d,v=(hi-o)/d;t0=Math.max(t0,Math.min(u,v));t1=Math.min(t1,Math.max(u,v))
    }
    if(t0<t1&&(share*=q)<.01)return 0
  }
  return share
}
// In steps, a lamp each (build-steps.js): the caller goes on when it has time.
export function* pictured(h){
  const n=h.floors.length,sum=new Float32Array(WIDE*n*LONG*3)
  for(const l of lampsOf(h)){
    const i0=Math.max(0,Math.floor((l.x-l.r-X0)/STEP)),i1=Math.min(WIDE-1,Math.ceil((l.x+l.r-X0)/STEP)),j0=Math.max(0,Math.floor((l.z-l.r-Z0)/STEP)),j1=Math.min(LONG-1,Math.ceil((l.z+l.r-Z0)/STEP))
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const x=X0+(i+.5)*STEP,z=Z0+(j+.5)*STEP,d=Math.hypot(x-l.x,z-l.z);if(d>=l.r)continue
      const v=l.k*(1-(d/l.r)**2)**2*through(h,l.f,l.x,l.z,x,z);if(v<.004)continue
      const o=(j*WIDE*n+l.f*WIDE+i)*3;sum[o]+=v*l.c[0];sum[o+1]+=v*l.c[1];sum[o+2]+=v*l.c[2]
    }
    yield
  }
  // The void over a high room gets the light of the floor below it.
  for(let f=1;f<n;f++)for(const q of h.floors[f-1].zones)if(q.high>4&&q.high<20){
    const i0=Math.round((q.x-q.w/2-X0)/STEP),i1=Math.round((q.x+q.w/2-X0)/STEP),j0=Math.round((q.z-q.d/2-Z0)/STEP),j1=Math.round((q.z+q.d/2-Z0)/STEP)
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)for(let c=0;c<3;c++){const o=j*WIDE*n+i;sum[(o+f*WIDE)*3+c]=Math.max(sum[(o+f*WIDE)*3+c],sum[(o+(f-1)*WIDE)*3+c]*.85)}
  }
  const out=new Uint8Array(sum.length/3*4)
  for(let i=0,o=0;i<sum.length;i+=3,o+=4){for(let c=0;c<3;c++)out[o+c]=Math.round(255*Math.sqrt(Math.min(1,sum[i+c]/MOST)));out[o+3]=255}
  return out
}
const maps=new Map()
export function* lightMap(h){
  if(maps.get(h.id)?.userData.done)return
  const data=yield* pictured(h),map=mapOf(h);map.image.data.set(data);map.needsUpdate=true;map.userData.done=true
}
function mapOf(h){
  if(maps.has(h.id))return maps.get(h.id)
  const n=h.floors.length,map=new T.DataTexture(new Uint8Array(WIDE*n*LONG*4),WIDE*n,LONG,T.RGBAFormat)
  Object.assign(map,{magFilter:T.LinearFilter,minFilter:T.LinearFilter,generateMipmaps:false,needsUpdate:true});map.clone=()=>map
  maps.set(h.id,map);return map
}
// ---- The paint. m: any material of the house or of its furniture; the same one lit by this house's picture, made once.
const made=new Map(),num=v=>{const s=String(+v.toFixed(5));return s.includes('.')?s:s+'.'}
export function lit(h,m,glow=false){
  const key=h.id+(glow?'+':'')+m.uuid;if(made.has(key))return made.get(key)
  const q=m.clone(),was=m.onBeforeCompile,name=m.customProgramCacheKey,n=h.floors.length,at=new T.Vector4(h.at.x,h.at.y,h.at.z,0),turn=new T.Vector2(Math.cos(h.at.a),Math.sin(h.at.a))
  q.userData={...m.userData}
  q.onBeforeCompile=(s,r)=>{
    was?.call(q,s,r);Object.assign(s.uniforms,{homeLight:{value:mapOf(h)},litLevel,homeAt:{value:at},homeTurn:{value:turn}})
    s.vertexShader=(glow?'attribute float aGlow;varying float vHomeGlow;\n':'')+'varying vec3 vHomeAt;uniform vec4 homeAt;uniform vec2 homeTurn;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
{vec4 homeSpot=vec4(transformed,1.);
#ifdef USE_INSTANCING
homeSpot=instanceMatrix*homeSpot;
#endif
homeSpot=modelMatrix*homeSpot;vec3 homeOff=homeSpot.xyz-homeAt.xyz;vHomeAt=vec3(homeOff.x*homeTurn.x-homeOff.z*homeTurn.y,homeOff.y,homeOff.x*homeTurn.y+homeOff.z*homeTurn.x);}${glow?'vHomeGlow=aGlow;':''}`)
    s.fragmentShader='#define NO_NEAR_LAMPS\n'+(s.fragmentShader.includes('uniform float litLevel')?'':'uniform float litLevel;')+`uniform sampler2D homeLight;varying vec3 vHomeAt;${glow?'varying float vHomeGlow;':''}
vec3 homeLit(){
  vec3 up=normalize(cross(dFdx(vHomeAt),dFdy(vHomeAt))),q=vHomeAt+up*vec3(.3,.16,.3);
  float strip=${n>1?`step(${num(h.floors[1].y-.12)},q.y)`:'0.'},foot=strip*${num(h.floors[1]?.y||0)};
  float u=clamp((q.x+${num(-X0)})/${num(STEP*WIDE)},.004,.996);
  vec3 c=texture2D(homeLight,vec2((u+strip)/${num(n)},(q.z+${num(-Z0)})/${num(STEP*LONG)})).rgb;
  c*=c*${num(MOST)};
  float high=clamp((q.y-foot)/3.2,0.,1.);
  return c*(up.y<-.5?.6:up.y>.5?1.:.55+.35*high)*(q.y>${num(Math.max(...h.lids.map(l=>l.y))+.05)}?.1:1.);
}
`+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=mix(.5,1.,litLevel)*(diffuseColor.rgb*homeLit()${glow?'+(vHomeGlow>2.?litLevel*vec3(1.,.7,.38)*(vHomeGlow-2.):vHomeGlow*diffuseColor.rgb)':''});`)
  }
  q.customProgramCacheKey=()=>(name?name.call(m):'')+'|b2074'+(glow?'g':'')+h.id
  made.set(key,q);return q
}
// ---- For whoever stands in or by a house: the few lamps nearest to a place, as night.js wants them (G.shipLamps).
const spot={}
export function lampsAt(q,out){
  for(const h of Object.values(homes)){
    if((q.x-h.at.x)**2+(q.z-h.at.z)**2>900||q.y<h.at.y-3)continue
    toHome(h,q.x,q.z,spot);const f=levelAt(h,q.y-h.at.y),near=[]
    for(const l of lampsOf(h))if(l.f===f&&(l.x-spot.x)**2+(l.z-spot.z)**2<49&&through(h,f,l.x,l.z,spot.x,spot.z)>.3)near.push(l)
    near.sort((a,b)=>(a.x-spot.x)**2+(a.z-spot.z)**2-(b.x-spot.x)**2-(b.z-spot.z)**2)
    for(const l of near.slice(0,5)){const w=toWorld(h,l.x,l.z);out.push({x:w.x,y:h.at.y+l.y,z:w.z,foot:h.at.y+h.floors[f].y,r:l.c[0]*l.k*1.4,g:l.c[1]*l.k*1.4,b:l.c[2]*l.k*1.4})}
  }
  return out
}
