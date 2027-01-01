// B1236, B1237, B1238 (rob M171-M173): no two stretches of a surface and no two neighbours of a model alike. Three
// shader features on top of what a shared material already does (material-variety.js puts them in), all of them
// world-placed or seeded from where a thing stands, so every player sees the same; no texture, mesh or draw of its own:
// * tiling: a repeating map (the gravel, the limestone wall, the platform pavers) is sampled twice at offsets that
//   change over a few metres of the world, and blended where they meet (Inigo Quilez's "texture repetition", the
//   cheap two-sample way). A pattern with joints moves only by whole stones (lattice), so its joints stay put.
// * macro: soft lighter and darker patches tens of metres across and a slight shift of hue (dry and lush grass,
//   older and newer paving and asphalt, weathered walls), from two noise fields of their own.
// * own: each house, roof, window frame, bench, bin or post its own tone, hue, wear and gloss, from a seed per
//   object: a vertex or instance attribute where many share a mesh, else the place of the instance or mesh.
// Kept subtle: the city is toy-like and low-poly; this should read as natural, not dirty. Pure, for the tests.
import {unit} from './repeat-rules.js'

// Per kind of surface. macro.tone and macro.hue are the most a patch changes the colour by (tone a fraction ±, hue
// the share of the way to dry or lush), over noise of two scales in metres; dry and lush multiply the colour at the
// two ends of the hue field. own: tone ±, hue ± (warm or cool), wear (the most a weathered spot darkens), gloss (± on
// the roughness) and dull (B1227: how much rougher such a spot is than the paint round it). tiling: lattice [u, v] the offsets snap to (0 free, 1 none that way) and cell, metres
// between changes of offset.
export const KINDS={
  // The tiles' ground: dry and lush grass a few tens of metres across; bare and paved ground only lighter or darker.
  // B1712: dry towards the palette's dry grass and lush towards its woodland floor (landcover-rules.js), paler and
  // darker, not more saturated.
  ground:{macro:{tone:.08,scale:[46,13],hue:.8,dry:[1.2,1.02,1.14],lush:[.8,.84,.9]}},
  // Streets: asphalt and paving laid in other years, older (lighter, warmer) and newer (darker, cooler) patches.
  road:{macro:{tone:.06,scale:[26,8],hue:.7,dry:[1.05,1.03,.96],lush:[.97,.98,1.03]}},
  // Houses and their roofs (facades.js, oldtown.js, townhouse.js) and their 3D parts (facade-kits.js).
  building:{macro:{tone:.03,scale:[90,23],hue:.5,dry:[1.04,1.02,.96],lush:[.97,.99,1.03]},own:{tone:.1,hue:.035,wear:.07,gloss:.08,dull:.12}},
  // The batched street things of a tile: benches, bins, lamp posts, shelters, kiosks, fences (prims-art.js batch()).
  thing:{macro:{tone:.02,scale:[40,11],hue:0},own:{tone:.07,hue:.02,wear:.09,gloss:.12,dull:.16}},
  // Toompark's gravel paths (a 64 px grit repeating every metre or so).
  gravel:{macro:{tone:.06,scale:[14,4],hue:.5,dry:[1.05,1.02,.95],lush:[.96,.98,1.02]},tiling:{lattice:[0,0],cell:3}},
  // Toompark's limestone wall: courses that run on, so the stones move along them only.
  stone:{macro:{tone:.05,scale:[18,5],hue:.6,dry:[1.05,1.02,.95],lush:[.96,.98,1.03]},tiling:{lattice:[0,1],cell:4}},
  // The bus station's platform pavers: a running bond of 4 × 8 a map, moved by whole pairs of rows and bricks.
  paving:{macro:{tone:.05,scale:[16,5],hue:.5,dry:[1.05,1.02,.95],lush:[.96,.98,1.03]},tiling:{lattice:[.25,.25],cell:3}}
}
// What part of a street (winter.js road patch: vSlush, vPaving) shows the macro patches how strongly: the markings
// stay crisp, the pavements show their relaid patches most.
export const ROAD={paved:1,asphalt:1,marking:.3,kerb:.6,pavement:1.3,other:.8}

export function features(kind){
  const k=KINDS[kind]
  if(!k)throw Error('material variety: no kind '+kind)
  return {tiling:!!k.tiling,macro:!!k.macro,own:!!k.own}
}

// A seed in (0, 1] for a thing standing at (x, z): 0 is kept for "none", when the shader falls back to the place
// of the instance or mesh. Same place, same seed for everybody (repeat-rules.js hash, to a decimetre).
export const seedOf=(x,z)=>.002+.998*unit(x,z,1237)

// The shader's own values from a seed, as the GLSL does it (fract of the seed times these): tone, hue, wear, gloss,
// each in [0, 1). For the tests.
export const MIX=[1,61.7,421.3,2903.9],SHIFT=[0,.37,.61,.13]
const fract=v=>v-Math.floor(v)
export const parts=s=>MIX.map((m,i)=>fract(Math.fround(s)*m+SHIFT[i]))
// What one thing gets: colour multipliers [r, g, b] (before its wear) and the change of its roughness.
export function own(kind,s){
  const o=KINDS[kind].own,[t,h,,g]=parts(s),tone=1+o.tone*(2*t-1),hue=o.hue*(2*h-1)
  return {rgb:[tone*(1+hue),tone*(1+.2*hue),tone*(1-hue)],rough:o.gloss*(2*g-1)}
}
// An offset of the map (0..1 each way) snapped to the pattern's lattice, as the GLSL does it.
export const snap=(o,lattice)=>o.map((v,i)=>lattice[i]>0?Math.floor(v/lattice[i]+.5)*lattice[i]:v)

// ---- GLSL
const n=v=>(+v).toFixed(4)
const v3=a=>`vec3(${a.map(n).join(',')})`
const v2=a=>`vec2(${a.map(n).join(',')})`
// The four corners of a cell go through the hash together: a call for each is copied out four times, and the walls and
// roads have a dozen of these; the driver builds that slower (B1249, tests/shader-cost.test.mjs).
export const noise=`float varNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec4 c=mod(vec4(i,i+1.),1024.);const vec2 k=vec2(127.1,311.7);
  c=fract(sin(vec4(dot(c.xy,k),dot(c.zy,k),dot(c.xw,k),dot(c.zw,k)))*43758.5453);
  c.xy=mix(c.xz,c.yw,f.x);return mix(c.x,c.y,f.y);}
// Two octaves on turned axes, so no patch lines up with the world's grid; 0..1 round .5.
float varMacro(vec2 p,vec2 s){return .65*varNoise(mat2(.8,.6,-.6,.8)*p/s.x)+.35*varNoise(mat2(.6,-.8,.8,.6)*p/s.y+19.7);}`

// B2423: how the world place changes from a pixel to the next one. Not dFdx(vVarAt): a place 68 km from the map's middle
// (Haapsalu, Hiiumaa, Tartu, Narva) is known to 8 mm only, and the walls' relief, which divides by the change, drew rings.
// The place from the camera is small and exact, and is the same surface's.
export const change=way=>`(-(vec4(dFd${way}(vViewPosition),0.)*viewMatrix).xyz)`
// The vertex shader's head and the lines after project_vertex: the world place and, with own, the seed (the
// attribute's, else from the place of the instance or mesh, to a decimetre).
export function vertex(kind){
  const f=features(kind)
  return {
    head:(f.own?'attribute float variety;varying float vVarSeed;':'')+'varying vec3 vVarAt;',
    body:`#ifdef USE_INSTANCING
      vVarAt=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;${f.own?'vec3 varO=(modelMatrix*instanceMatrix[3]).xyz;':''}
      #else
      vVarAt=(modelMatrix*vec4(transformed,1.)).xyz;${f.own?'vec3 varO=modelMatrix[3].xyz;':''}
      #endif
      ${f.own?'vVarSeed=variety>0.?variety:.002+.998*fract(sin(dot(mod(floor(varO.xz*10.+.5),4096.),vec2(12.9898,78.233)))*43758.5453);':''}`
  }
}
export function fragmentHead(kind){
  const f=features(kind)
  return 'varying vec3 vVarAt;'+(f.own?'varying float vVarSeed;':'')+'\n'+noise+(f.tiling?'\n'+sampler(kind):'')
}
// The two-sample lookup that hides a map's repeat (only for the kinds with tiling). The offsets change where a
// world-placed noise steps; the blend leans on the darker sample, so the seam follows the pattern.
function sampler(kind){
  const {lattice,cell}=KINDS[kind].tiling
  const axis=(l,c)=>l>0?`floor(o.${c}/${n(l)}+.5)*${n(l)}`:'o.'+c
  return `vec2 varSnap(vec2 o){return vec2(${axis(lattice[0],'x')},${axis(lattice[1],'y')});}
vec4 varTexture(sampler2D t,vec2 uv,vec2 at){
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  float l=varNoise(at/${n(cell)})*8.,i=floor(l),f=fract(l);
  vec2 oa=varSnap(sin(vec2(3.,7.)*i)*.5+.5),ob=varSnap(sin(vec2(3.,7.)*(i+1.))*.5+.5);
  vec4 a=textureGrad(t,uv+oa,dx,dy),b=textureGrad(t,uv+ob,dx,dy);
  return mix(a,b,smoothstep(.2,.8,f-.1*dot(a.rgb-b.rgb,vec3(1.))));
}`
}
// In place of three.js's map_fragment for the kinds with tiling.
export const mapFragment=`#ifdef USE_MAP
  diffuseColor*=varTexture(map,vMapUv,vVarAt.xz);
#endif`
// After roughnessmap_fragment: diffuseColor and roughnessFactor are known and nothing has lit them yet.
export function fragment(kind){
  const k=KINDS[kind],m=k.macro,o=k.own,lines=[]
  // How strongly this fragment takes the patches: the part of a street; the hue only on the grass of the ground.
  let weight='1.',hueWeight='1.'
  if(kind==='road')weight=`(vPaving>.5?${n(ROAD.paved)}:abs(vSlush)<1.5?${n(ROAD.asphalt)}:vSlush<4.?${n(ROAD.marking)}:vSlush<4.6?${n(ROAD.kerb)}:vSlush<6.?${n(ROAD.pavement)}:${n(ROAD.other)})`
  if(kind==='ground'){
    lines.push('float varVeg=smoothstep(0.,.03,diffuseColor.g-max(diffuseColor.r*.82,diffuseColor.b*2.2));')
    hueWeight='varVeg'
    weight='(1.-gStone)' // B1276: an old town's stone (winter.js) keeps the tone of the cobbled streets in it
  }
  if(m){
    lines.push(`float varW=${weight},varM=varMacro(vVarAt.xz,${v2(m.scale)})-.5;`)
    lines.push(`diffuseColor.rgb*=1.+${n(2*m.tone)}*varM*varW;`)
    if(m.hue>0)lines.push(`float varH=varMacro(vVarAt.zx+vec2(53.,-31.),${v2(m.scale.map(s=>s*1.3))})-.5;
diffuseColor.rgb*=mix(vec3(1.),varH>0.?${v3(m.dry)}:${v3(m.lush)},min(1.,abs(varH)*2.)*${n(m.hue)}*varW*${hueWeight});`)
  }
  if(o){
    lines.push(`vec4 varR=fract(vVarSeed*vec4(${MIX.map(n).join(',')})+vec4(${SHIFT.map(n).join(',')}));
float varT=1.+${n(o.tone)}*(2.*varR.x-1.),varU=${n(o.hue)}*(2.*varR.y-1.);
diffuseColor.rgb*=varT*vec3(1.+varU,1.+.2*varU,1.-varU);`)
    // Wear: weathered spots, streaked a little down a wall; the fine octave fades out before it would shimmer.
    lines.push(`vec2 varQ=vVarAt.xz+vVarAt.y*vec2(.13,.29);float varPx=length(fwidth(varQ));
float varN=.6*varNoise(varQ*.7)+.4*mix(varNoise(varQ*2.9+7.),.5,smoothstep(.05,.3,varPx));
float varS=varR.z*smoothstep(.35,.85,varN);
diffuseColor.rgb*=1.-${n(o.wear)}*varS;
roughnessFactor=clamp(roughnessFactor+${n(o.gloss)}*(2.*varR.w-1.)+${n(o.dull)}*varS,.04,1.);`)
  }
  return '{\n'+lines.join('\n')+'\n}'
}
