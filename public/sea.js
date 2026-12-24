import {T} from './art.js'
import {datum,terrain,deck,overWater,waterLevel,surfaceOf,fineGround,iced,freezes} from './streets.js'
import {crosses,coverSteps,cuts,rise,clearOf,shoulder} from './water-rules.js'
import {sheet,levelAt,wade} from './water-level-rules.js'
import {carrier} from './grades.js'
import {late,finish} from './build-steps.js'
import {vertexNormals} from './vertex-normals.js'
import {now} from './season.js'
import {onJetty} from './fish-rules.js'
import {waveMap} from './waves.js'
import {gustGlsl,windUniforms} from './wind-rules.js'
import {street} from './street-mirror.js'
import {mirrorGlsl} from './street-mirror-rules.js'
import {shader as lookShader,farShader,hazeShader,FADE,AIR,BED,TAKES,DEPTH,SWAY,WIND,POND,encodeDepth} from './water-look-rules.js'
import {shader as ringShader,ringUniforms,RAIN} from './ring-rules.js'
import {SHORE,shoreField,shoreAt,softField,strips,encode} from './shore-rules.js'

// B1728: the smooth shore (shore-rules.js), worked out once for a tile's sea and shared by every copy of the tile
// that carries the same strips: the distance field and its softness. A tile worker works it out with the tile's ground
// (ground-job-rules.js, city.js paintCover); adoptShore() takes it in. Null on a tile with no sea round it.
const fields=new WeakMap()
const keyOf=t=>t?.sea?.length?t.sea:t?.seaNear?.length?t.seaNear:null
const fits=(f,t)=>f&&f.x===t.x&&f.z===t.z&&f.near===t.seaNear
// The shore once it is there, else null (inBay() then goes by the strips; the tile is not shown before it is in).
export function knownShore(t){
  const key=keyOf(t),f=key&&fields.get(key)
  return fits(f,t)?f:null
}
// What a ground job needs to work out a tile's shore: its strips in world metres; null when it has no sea round it.
export const seaOf=t=>keyOf(t)?{rects:strips(t),near:!!t.seaNear}:null
export function adoptShore(t,field,soft){
  const key=keyOf(t)
  if(key)fields.set(key,{x:t.x,z:t.z,near:t.seaNear,field,soft})
}
// The shore, worked out here and now if no worker brought it (no ground job: the photo's A/B, a test).
export function shoreOf(t){
  const key=keyOf(t)
  if(!key)return null
  let f=knownShore(t)
  if(!f){f={x:t.x,z:t.z,near:t.seaNear,field:shoreField(strips(t),t.x-150,t.z-150,{near:!!t.seaNear}),soft:null};fields.set(key,f)}
  return f.field
}
// In the water the player sees: under the smooth shore line; off it (past the tile's square), or before the tile's
// shore has come, the strips themselves.
export function inBay(tile,x,z){
  const field=knownShore(tile)?.field,d=field&&shoreAt(field,x,z)
  const wet=d!=null?d<0:!!tile?.sea?.some(([a,b,c,d])=>x>=tile.x+a&&x<tile.x+b&&z>=c&&z<d)
  return wet&&deck(tile,x,z)==null
}

// Paths and bridges over or along a pond stay walkable within their mapped width.
function onWay(tile,x,z){
  for(const {line,width} of tile.ways||[]){
    const reach=width/2+.6
    for(let i=1;i<line.length;i++){
      const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz
      const f=len2<.01?0:Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/len2))
      if(Math.hypot(x-ax-dx*f,z-az-dz*f)<reach)return true
    }
  }
  return false
}
// B892: in winter Šnelli tiik is frozen, and the Anne canal in Tartu (B1785). Its ice is ground to walk on, never water to swim in.
export const frozen=poly=>now.season==='winter'&&poly[0].every((v,i,ring)=>i%2||freezes(v,ring[i+1]))
// B1743: where the water's level is known, it is where the surface lies over the ground; else inside its outline.
const pond=(tile,x,z,ice)=>{
  const level=waterLevel(tile,x,z),known=level!==null&&tile.lie.known
  const wet=known&&(ice||!iced(x,z))&&terrain(tile,x,z)<level-.02||!!tile?.ponds?.some((poly,k)=>!known?.[k]&&(ice||!frozen(poly))&&poly.reduce((odd,r)=>odd!==crosses(r,x,z),false))
  return wet&&!onWay(tile,x,z)&&!onJetty(x,z)
}
export {waterLevel}
// Where one swims (or, with `least`, where it is at least that deep: a car drowns before a man): off the wading depth of
// a body whose level is known, anywhere in another.
export function swims(tile,x,z,least=wade+.02){
  if(!inWater(tile,x,z))return false
  const level=waterLevel(tile,x,z)
  return level===null||terrain(tile,x,z)<level-least
}
export const inPond=(tile,x,z)=>pond(tile,x,z,false)
export const inWater=(tile,x,z)=>inBay(tile,x,z)||inPond(tile,x,z)
// B1325: on the ice of a frozen pond.
export const icy=(tile,x,z)=>pond(tile,x,z,true)&&!pond(tile,x,z,false)
// Where nothing may grow or stand: water in any season, frozen or not.
export const waterbed=(tile,x,z)=>inBay(tile,x,z)||pond(tile,x,z,true)||!!tile?.lie&&!!tile.ponds?.some(poly=>poly.reduce((odd,r)=>odd!==crosses(r,x,z),false))&&!onWay(tile,x,z)&&!onJetty(x,z)

export const tide={value:0}
// B1726: shared with ponds and the open sea off Aegna. The tier is uniform across a draw, so
// switching detail costs no shader compile. The light follows the dome and the weather in aerial.js.
export const waves={value:waveMap()}
export const waterLight={value:new T.Vector4()},waterState={value:new T.Vector4()},waterLamp={value:new T.Vector4()}
// B1728: a tile's shore (shore-rules.js) as a two-channel map: the signed distance and how natural the shore is
// (a beach 1, a harbour's quay 0).
// Off the bay (ponds, the open sea by the ferry and Aegna) shoreBox.w is 0 and the water is deep everywhere.
// B1265: a tile's lakes and rivers of known level have their depth there instead (shoreBox.w 2, depthOf below).
const deep=new T.DataTexture(new Uint8Array([0,255]),1,1,T.RGFormat);deep.needsUpdate=true
// A whole number of turns per tide cycle (4096 s), so nothing jumps when the clock wraps.
const turn=k=>(2*Math.PI*k/4096).toFixed(6),F=v=>Number.isInteger(v)?v+'.':String(v)
const water=calm=>new T.ShaderMaterial({
  uniforms:{time:tide,waves,waterLight,waterState,waterLamp,shore:{value:deep},shoreBox:{value:new T.Vector4(0,0,0,0)},...windUniforms,...street,...ringUniforms,...T.UniformsUtils.clone(T.UniformsLib.fog)},fog:true,side:T.DoubleSide,
  vertexShader:`
    #include <fog_pars_vertex>
    varying vec3 world;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      vec4 mvPosition=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader:`
    #include <fog_pars_fragment>
    varying vec3 world;
    uniform float time;
    uniform sampler2D waves,shore;
    uniform vec4 waterLight,waterState,waterLamp,shoreBox;
    ${gustGlsl}
    ${mirrorGlsl({deck:true,sharp:true,foot:true})}
    ${lookShader}
    ${farShader}
    ${hazeShader}
    uniform float waterRain;
    ${ringShader}
    // xy: slope, z: crest height. Rotate the slopes back from the patch's wind direction.
    // Travel a whole number of repeats per tide cycle (4096 seconds), shorter waves moving slower.
    vec3 wave(vec2 p,vec2 wind,float scale,vec2 travel){
      mat2 turn=mat2(wind,vec2(-wind.y,wind.x));
      vec3 w=texture2D(waves,(p*turn)*scale-travel*(time/4096.)).xyz-vec3(128./255.);
      return vec3(turn*w.xy,w.z);
    }
    void main(){
      // B1728: the shore: past its line the ground shows (the mesh reaches a little over it), towards it the water
      // shallows. A harbour's quays (shore-rules.js HARBOURS) keep deep water to the wall.
      float sd=-${F(SHORE.water)},soft=1.,bed=${F(BED.quay)};
      if(shoreBox.w>1.5)bed=texture2D(shore,(world.xz-shoreBox.xy)*shoreBox.z).r*${F(DEPTH.full)};
      else if(shoreBox.w>.5){vec2 sh=texture2D(shore,(world.xz-shoreBox.xy)*shoreBox.z).rg;sd=sh.r*${F(SHORE.water+SHORE.land)}-${F(SHORE.water)};soft=sh.g;bed=waterBed(-sd,soft);}
      if(sd>0.)discard;
      float depth=-sd,shallow=(1.-smoothstep(0.,13.,depth))*(.25+.75*soft);
      if(shoreBox.w>1.5)shallow=(1.-smoothstep(0.,1.6,bed))*.6;
      vec3 eye=normalize(cameraPosition-world);
      float day=waterState.x,wet=waterState.y,tier=waterState.z;
      // B1728: seen from far the 33 m patch must not repeat: a slow field kilometres across warps the waves and
      // varies the wind over the bay, rougher and darker in a gust, smooth and sky-bright in a calm.
      float g1=texture2D(waves,mat2(.8,-.6,.6,.8)*world.xz/1733.-vec2(1.,0.)*(time/4096.)).z-.5;
      float g2=tier<2.5?texture2D(waves,mat2(-.28,.96,-.96,-.28)*world.xz/619.-vec2(-1.,2.)*(time/4096.)).z-.5:0.;
      // B1258: and the wind's own gusts run over it (wind.js), and its strength makes the waves.
      float blown=${F(WIND.still)}+${F(+(1-WIND.still).toFixed(3))}*min(${F(WIND.full)},windWay.z/.6);
      float gust=clamp(.15+1.6*(g1+.6*g2)+.7*windGust(world.xz,0.),0.,1.);
      vec2 p=world.xz+vec2(g1,g2)*9.;
      vec3 w=wave(p,vec2(.8,.6),1./33.,vec2(281.,21.))*waterAlong(vec2(.8,.6),windWay.xy);
      w+=wave(p,vec2(.96,-.28),1./12.7,vec2(407.,-39.))*.83*waterAlong(vec2(.96,-.28),windWay.xy);
      if(tier<2.5){
        w+=wave(p,vec2(.28,.96),1./5.1,vec2(677.,61.))*.6*waterAlong(vec2(.28,.96),windWay.xy);
        if(tier<1.5){
          w+=wave(p,vec2(.6,-.8),1./2.17,vec2(1053.,-97.))*.43*waterAlong(vec2(.6,-.8),windWay.xy);
          w+=wave(p,vec2(1.,0.),1./.81,vec2(1781.,138.))*.29*waterAlong(vec2(1.,0.),windWay.xy);
        }
      }
      float far=smoothstep(250.,1600.,length(cameraPosition-world));
      vec2 slope=w.xy*(${calm?'.19':'.73'}+wet*.13)*blown*mix(.45,1.4,gust)*(1.-.5*shallow)*(1.-.4*far);
      // B1264: the rings and wakes of what moves in it, and the rain's (ring-rules.js), over the waves.
      vec2 rung=vec2(0.);
      if(ringCount+wakeCount>.5&&tier<2.5)rung=ringSlope(world.xz,time);
      if(waterRain>.01&&tier<1.5){float near=length(cameraPosition-world);if(near<${F(RAIN.near)})rung+=rainSlope(world.xz,time,waterRain)*(1.-smoothstep(${F(RAIN.near*.5)},${F(RAIN.near)},near));}
      slope+=rung;
      vec3 normal=normalize(vec3(slope.x,1.,slope.y));
      vec3 reflected=reflect(-eye,normal);
      // Schlick for air/water. Below-horizon rays see another wave face.
      float edge=1.-clamp(dot(normal,eye),0.,1.);
      float fresnel=.021+.979*edge*edge*edge*edge*edge;
      vec3 sky=vec3(0.);
      #ifdef USE_FOG
        sky=tier<2.5?aerialSkyLinear(reflected):mix(aerialHorizon,aerialMid,clamp(reflected.y*4.,0.,1.));
      #endif
      // B1265: the houses, boats, posts and cars in it, torn by the waves; a rough sea keeps only their colour.
      float rough=${F(SWAY.least)}+${F(SWAY.blur)}*length(slope);
      if(cityOn>0.&&far<.5){
        vec4 seen=streetMirror(world,normalize(vec3(reflected.x,abs(reflected.y)+.002,reflected.z)),rough);
        sky=sky*(1.-seen.a)+seen.rgb;
      }
      float crest=clamp(.4+w.z,0.,1.);
      vec3 body=mix(vec3(.005,.035,.057),vec3(.015,.117,.13),crest*crest)*mix(1.3,.8,gust);
      // B1728: over sand the shallows turn a light green.
      body=mix(body,vec3(.07,.16,.13),shallow*.8);
      // One flank of a ring is lighter than the other also where one looks straight down into the water.
      body*=1.+clamp(dot(rung,vec2(.9,1.2)),-.45,.9);
      float lit=.025+day*(.98-.43*wet);
      body*=lit;
      // The bed, where the eye's ray, bent at the surface, comes to it, through as much water as lies between.
      if(bed<${F(BED.show)}&&tier<2.5){
        vec3 down=refract(-eye,normal,${AIR.toFixed(4)});
        float path=bed/max(-down.y,.2);
        vec3 ground=waterFloor(waves,world.xz+down.xz*path,bed,time,waterLight.w,step(tier,1.5)*(1.-smoothstep(20.,60.,length(cameraPosition-world))))*lit${calm?`*vec3(${POND.mud.map(F).join(',')})`:''};
        // The foot of a post or a boat's hull under the water, bent the same way.
        if(boxes>.5){vec4 foot=streetFoot(world,down,path);ground=mix(ground,foot.rgb*lit,foot.a);}
        body=mix(body,ground,exp(-vec3(${TAKES.map(k=>F(+(k*(calm?POND.murk:1)).toFixed(3))).join(',')})*(bed+path)*.5)*(1.-smoothstep(${F(BED.show*.6)},${F(BED.show)},bed)));
      }
      vec3 color=mix(body,sky,fresnel*(.32+.52*smoothstep(-.18,.08,reflected.y)));
      // A broken path of light on facets facing the sun (moon after dusk).
      float glint=max(0.,dot(reflected,waterLight.xyz));
      vec3 light=mix(vec3(.48,.62,1.),mix(vec3(1.,.43,.16),vec3(1.,.93,.78),day*day),smoothstep(.1,.45,day));
      float shine=tier<2.5?pow(glint,740.)+.05*pow(glint,48.):pow(glint,220.);
      color+=light*waterLight.w*shine;
      if(tier<1.5){
        float cap=${calm?'0.':'smoothstep(.57,.84,w.z)*waterState.w'};
        color=mix(color,vec3(.65,.78,.79)*day,cap);
        if(waterLamp.w>0.){
          vec3 toLamp=waterLamp.xyz-world;
          float spot=max(0.,dot(reflected,normalize(toLamp)));
          color+=vec3(.36,.16,.04)*waterLamp.w*pow(spot,62.)/(1.+.008*dot(toLamp,toLamp));
        }
      }
      // B1728: the surf, from the same distance and the clock: a wash line at the water's edge that runs up and back,
      // and on a beach (full detail) lines of foam rolling in, broken up by the wave crests.
      float swell=tier<2.5?sin(time*${turn(600)}+dot(world.xz,vec2(.11,.07))+w.z*3.):0.;
      float reach=.22+(.5+.38*swell)*soft;
      float foam=1.-smoothstep(reach*.55,reach,depth);
      if(tier<1.5){
        float roll=1.-fract(depth/5.5+time*${F(900/4096)}+w.z*.9);
        foam=max(foam,.75*pow(roll,4.)*(1.-smoothstep(1.,8.,depth))*smoothstep(-.12,.22,w.z+.1*g1)*soft);
      }
      // B1264: a wake's, in flecks.
      foam=max(foam,ringFoam*smoothstep(-.3,.28,w.z+.35*ringFoam));
      color=mix(color,vec3(.86,.92,.92)*(.03+.97*day)*(1.-.25*wet),foam);
      // B1963: the waves give way to the far water before the fog and the far sea (skyline.js) take over, so no edge ends them.
      #ifdef USE_FOG
        color=mix(color,farWater(waves,world.xz,-eye,time,day,wet),smoothstep(fogNear*${F(FADE[0])},fogNear*${F(FADE[1])},vFogDepth));
      #endif
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment> // B1303, B1304: the same curve and exposure as the shore around it
      #include <colorspace_fragment>
      #include <fog_fragment>
      ${calm?'':`// and the far sea's haze comes on by and by, not in the few rows of pixels where the fog begins.
      #ifdef USE_FOG
        gl_FragColor.rgb=mix(gl_FragColor.rgb,aerialTone.x>0.?aerialSky(vAerialWay):fogColor,seaHaze(vFogDepth,fogNear,fogFar));
      #endif`}
    }`
})
export const seaMaterial=water(false)
// B1500: the pond stays level and has only quiet ripples.
export const pondMaterial=water(true)
// B1728: a tile's own copy of the sea's material: its shore map, every other uniform the shared one (so the light,
// fog and clock set on seaMaterial reach it), and the same program.
function seaFor(field,soft){
  const N=field.size,data=new Uint8Array(N*N*2)
  for(let n=0;n<N*N;n++){data[2*n]=field.data[n];data[2*n+1]=soft[n]}
  const map=new T.DataTexture(data,N,N,T.RGFormat)
  map.unpackAlignment=1;map.magFilter=map.minFilter=T.LinearFilter;map.generateMipmaps=false;map.needsUpdate=true
  const m=new T.ShaderMaterial({vertexShader:seaMaterial.vertexShader,fragmentShader:seaMaterial.fragmentShader,fog:true,side:T.DoubleSide})
  m.uniforms=Object.create(seaMaterial.uniforms)
  // Texel middles on the tile's points: u = (x − x0 + step/2) / (size · step).
  m.uniforms.shore={value:map}
  m.uniforms.shoreBox={value:new T.Vector4(field.x0-field.step/2,field.z0-field.step/2,1/(N*field.step),1)}
  m.addEventListener('dispose',()=>map.dispose())
  return m
}
// B1265: the lakes, ponds and rivers of a tile whose level is known: how deep they are, a texel every 3.125 m as the
// ground's own mesh, made once with the tile.
function* pondFor(t){
  const N=DEPTH.size,step=300/(N-1),data=new Uint8Array(N*N)
  for(let j=0;j<N;j++){
    if(late())yield
    for(let i=0;i<N;i++){const x=t.x-150+i*step,z=t.z-150+j*step,level=waterLevel(t,x,z);if(level!==null)data[j*N+i]=encodeDepth(level-terrain(t,x,z))}
  }
  const map=new T.DataTexture(data,N,N,T.RedFormat)
  map.unpackAlignment=1;map.magFilter=map.minFilter=T.LinearFilter;map.generateMipmaps=false;map.needsUpdate=true
  const m=new T.ShaderMaterial({vertexShader:pondMaterial.vertexShader,fragmentShader:pondMaterial.fragmentShader,fog:true,side:T.DoubleSide})
  m.uniforms=Object.create(pondMaterial.uniforms)
  m.uniforms.shore={value:map};m.uniforms.shoreBox={value:new T.Vector4(t.x-150-step/2,t.z-150-step/2,1/(N*step),2)}
  m.addEventListener('dispose',()=>map.dispose())
  return m
}

// B1728: the water reaches over every cell of the ground's grid the shore line passes through, and its shader cuts it
// on the line (shore-rules.js): no staircase of the 2 m strips. Its points lie on the ground's triangles (the same
// x+z diagonal) a rise over them, as the strips' did (B1726). The waves are all in the normals.
export function bay(t){
  const field=shoreOf(t)
  if(!field)return
  const cells=fineGround(t)?96:16,cell=300/cells,N=field.size,per=(N-1)/cells,dry=encodeDry
  const points=[],indices=[],nodes=new Int32Array((cells+1)**2).fill(-1)
  const vertex=(i,j)=>{
    const k=j*(cells+1)+i
    if(nodes[k]<0){
      const x=t.x-150+i*cell,z=t.z-150+j*cell
      nodes[k]=points.length/3;points.push(x,terrain(t,x,z)+rise,z)
    }
    return nodes[k]
  }
  for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){
    // Any texel in or just round the cell under water.
    const a0=Math.max(0,Math.floor(i*per)-1),a1=Math.min(N-1,Math.ceil((i+1)*per)+1)
    const b0=Math.max(0,Math.floor(j*per)-1),b1=Math.min(N-1,Math.ceil((j+1)*per)+1)
    let wet=false
    for(let b=b0;b<=b1&&!wet;b++)for(let a=a0;a<=a1;a++)if(field.data[b*N+a]<dry){wet=true;break}
    if(!wet)continue
    const nw=vertex(i,j),ne=vertex(i+1,j),sw=vertex(i,j+1),se=vertex(i+1,j+1)
    indices.push(nw,ne,sw,sw,ne,se)
  }
  if(!indices.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(indices)
  const f=knownShore(t)
  const mesh=new T.Mesh(geo,seaFor(field,f.soft||=softField(field)))
  mesh.name='Tallinna laht';mesh.userData.tileGeometry=true;mesh.userData.own=true;t.g.add(mesh)
}
const encodeDry=encode(0)

let ice
const iceMaterial=()=>ice||=new T.MeshStandardMaterial({color:0xd3ebf5,roughness:.28,flatShading:true,side:T.DoubleSide})
// Ponds use the bay's surface. Inland water (B860) is flat [x,z,...] rings, the outline first and any islands after
// it, even-odd over all rings (water-rules.js), so islands and clipped seams stay dry.
// B1734: pondSteps() is the same with pauses, for the tile build.
export const ponds=t=>finish(pondSteps(t))
export function* pondSteps(t){
  yield* levelWater(t)
  const rest=t.grid&&t.lie?t.ponds.filter((_,k)=>!t.lie.known[k]):t.ponds||[],solid=rest.filter(frozen),open=rest.filter(p=>!solid.includes(p))
  yield* surface(t,open,rise,pondMaterial,'Tiigid')
  // Ice lies just over the ground that people walk on.
  if(solid.length){const ice=yield* surface(t,solid,.07,iceMaterial(),'Jää');if(ice)ice.receiveShadow=true}
}
// B1743: the water whose level is known, a sheet that lies level (a river's falls evenly along it) over every cell of the
// ground's mesh it reaches: the ground comes down through it, so the shore is where the two meet. One mesh for all of it.
function* levelWater(t){
  const lie=t.grid&&t.lie
  if(!lie)return
  const cell=300/16,box=[t.x-150,t.z-150,t.x+150,t.z+150],open=[],solid=[]
  // A road keeps its ground, over the water nearly everywhere: only where it lies as low as the water is that cut away.
  const drowned=(x,z)=>{const level=waterLevel(t,x,z);return level!==null&&terrain(t,x,z)<level+.05}
  const low=c=>c.some(([x,z],k)=>{
    const [u,v]=c[(k+1)%c.length],n=Math.ceil(Math.hypot(u-x,v-z)/3)||1
    for(let e=0;e<n;e++)if(drowned(x+(u-x)*e/n,z+(v-z)*e/n))return true
    return false
  })
  const cut=[]
  for(const c of cuts([...t.ways||[],...t.reach||[]],box,w=>!!(t.grades?.length&&carrier(t.grades,w)))){if(late())yield;if(low(c))cut.push(c)}
  cut.push(...bridgeCuts(t))
  yield
  for(const [b,level] of lie.levels.entries()){
    const rings=sheet(lie.wet,b,t.x,t.z)
    if(!rings.length)continue
    yield
    const [x0,z0]=rings[0],points=iced(x0+1,z0+1)?solid:open
    for(const [p,q,r] of yield* coverSteps(rings,box,cut,cell)){
      if(late())yield
      for(const [x,z] of [p,q,r])points.push(x,levelAt(level,t.x,t.z,x,z)-datum,z)
    }
  }
  if(open.length){const mesh=yield* waterMesh(t,open,yield* pondFor(t),'Tiigid');mesh.userData.own=true}
  const ice=yield* waterMesh(t,solid,iceMaterial(),'Jää');if(ice)ice.receiveShadow=true
}
// B1500: the water of the tile's own square, out of the roads over it, on the ground mesh's own grid (water-rules.js
// cover): the old ear-cut triangles split at their middles left cracks and slivers, and the seams overlapped.
function* surface(t,polys,height,material,name){
  if(!polys.length)return
  const box=[t.x-150,t.z-150,t.x+150,t.z+150],cell=fineGround(t)?300/96:300/48
  const skip=w=>!!(t.grades?.length&&carrier(t.grades,w))
  const cut=[...cuts([...t.ways||[],...t.reach||[]],box,skip),...bridgeCuts(t)]
  yield
  const nodes=new Map(),node=(i,j)=>{const k=i*1e6+j;let h=nodes.get(k);if(h===undefined)nodes.set(k,h=terrain(t,i*cell,j*cell)+height);return h}
  const points=[]
  for(const poly of polys)for(const [a,b,c,col,row,upper] of yield* coverSteps(poly,box,cut,cell)){
    if(late())yield
    for(const [x,z] of [a,b,c]){
      // Linear in the ground mesh's triangle, so pieces meet without a step and a crack between them.
      const u=x/cell-col,v=z/cell-row
      points.push(x,upper?node(col+1,row+1)*(u+v-1)+node(col+1,row)*(1-v)+node(col,row+1)*(1-u):node(col,row)*(1-u-v)+node(col+1,row)*u+node(col,row+1)*v,z)
    }
  }
  return yield* waterMesh(t,points,material,name)
}
function* waterMesh(t,points,material,name){
  if(!points.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));yield* vertexNormals(geo)
  const mesh=new T.Mesh(geo,material)
  mesh.name=name;mesh.userData.tileGeometry=true;t.g.add(mesh);return mesh
}
// B1500: where an OSM bridge over water stays under clearance over it (by its ends, where the hump of overWater
// eases into the road), the water is cut under it like under a road, a metre at a time.
export function bridgeCuts(t){
  const out=[]
  for(const w of t.ways||[]){
    // B1606: a bridge on a measured deck over water (bridge-decks.json) too, by its ends where it eases into the bank.
    if(!w.bridge||!overWater(t,w).over&&!(t.grades?.length&&carrier(t.grades,w)?.water))continue
    const r=w.width/2+shoulder(w)
    for(let i=1;i<w.line.length;i++){
      const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],l=Math.hypot(bx-ax,bz-az),n=Math.ceil(l)
      if(l<.1)continue
      const ux=(bx-ax)/l,uz=(bz-az)/l
      for(let k=0;k<=n;k++){
        const s=l*k/n,x=ax+ux*s,z=az+uz*s
        if(Math.abs(x-t.x)>151+r||Math.abs(z-t.z)>151+r)continue // B1606: only what reaches the tile's own water
        if(deck(t,x,z,w)>=surfaceOf(t,x,z)+clearOf(w.width<4)-.05)continue
        const s0=Math.max(0,s-.6),s1=Math.min(l,s+.6),nx=-uz*r,nz=ux*r
        out.push([[ax+ux*s0+nx,az+uz*s0+nz],[ax+ux*s1+nx,az+uz*s1+nz],[ax+ux*s1-nx,az+uz*s1-nz],[ax+ux*s0-nx,az+uz*s0-nz]])
      }
    }
  }
  return out
}

// base: where the body hangs under the ground one swims over; 0 where that ground is the float itself (B1743, streets.js afloat).
export function swim(body,time,moving,base=-.95){
  body.position.y=base+Math.sin(time*4)*.048
  const {arms,legs,shins}=body.userData.joints
  body.rotation.x=moving?-.41:0
  for(let i=0;i<2;i++){
    const wave=time*4+i*Math.PI
    arms[i].rotation.x=moving?1.4+Math.sin(wave)*1.5:.6
    arms[i].rotation.z=(i?1:-1)*(.84+.4*Math.cos(wave))
    legs[i].rotation.x=-.44+.32*Math.sin(wave)
    shins[i].rotation.x=-.37
  }
}
