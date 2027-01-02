// B2154: the city's middle level on the screen (rules and file format: middle-rules.js; made by tools/pack-middle.mjs). From the air the full tiles
// (city.js) are few and dear and the skyline's boxes (skyline.js) plain: between the two stands this, each square three draws: its ground with
// the streets, its houses, its trees. It takes over from the full tiles as the skyline does, in the same haze and the same squeezed depth, and gives way to the
// skyline by shares of the pixels (midShares), so there is always something there. On phones with enough memory (middle-switch.js).
import {T} from './art.js'
import {G,onFrame,onSetup,testApi,p,w,town,scene,camera,renderer} from './game.js'
import {uniforms as far} from './skyline.js'
import {middleOn,shares} from './middle-switch.js'
import {cover} from './winter.js'
import {sight} from './weather.js'
import {noise} from './fade-art.js'
import {farShader} from './water-look-rules.js'
import {atlas} from './facades.js'
import {STRIPS} from './facade-walls.js'
import {windows} from './lit-windows.js'
import {facadeRows} from './night-rules.js'
import {velocity,full} from './tile-ahead.js'
import {panes,glsl,HAZE,SQUEEZE,BLUE,BLUE_OVER,GLASS,GLASS_SHARE,WINDOW} from './skyline-rules.js'
import {far as farSquare} from './tile-pool.js'
import {FORMAT as COUNTRY,marks,quarterOf,reachOf} from './far-rules.js'
import {AUTUMN} from './ground-detail-rules.js'
import {decode,indexes,wanted,spare,awake,RAYS,rayOf,freeWay,aims,fade,fullReach,sharesGLSL,cellOf,slot,nameOf,readable,LEVELS,FILE,TILE,REACH,TURNS,ROOMS,STOREYS,KINDS,WIDE,SHARES,ATONCE,farOf} from './middle-rules.js'

const F=v=>(+v).toFixed(4),V=l=>`vec3(${l.map(F).join(',')})`
const stands=new Float32Array(SHARES*SHARES*2),goal=new Float32Array(SHARES*SHARES*2)
// Snow on the ground by what lies there (tools/middle-reduce.mjs LIES): most on grass, some on a road.
const head=`uniform float fogFar;uniform float midLevel;uniform vec2 skySeam;
varying float vSkyDepth;varying vec2 vSkyAt;varying float vSkyTaken;varying vec2 vMidAt;varying vec3 vMidColour;varying float vMidUp;`

function look(kind,level,picture=null){
  const ground=kind==='ground',houses=kind==='houses',trees=kind==='trees'
  const m=new T.MeshLambertMaterial({color:0xffffff,side:trees?T.FrontSide:T.DoubleSide,flatShading:houses})
  m.defines={[`MID_${kind.toUpperCase()}`]:''}
  // B1982: still: the material's own, not shared by the city. Taken for shared (own/patches.js) each square had a place for
  // its level in the common numbers, that place in its text, and so programs of its own: 102 times the same one, 13 to 50 ms each on the way.
  // A material used again comes with another picture, but always on a new mesh.
  const own={midLevel:{value:level,still:true},midPicture:{value:picture,still:true}};m.userData.picture=own.midPicture
  m.onBeforeCompile=s=>{
    const walls=houses?atlas():null
    Object.assign(s.uniforms,far,own,{midShares:shares,uSnow:cover.snow,uAutumn:cover.autumn},houses?{midWalls:{value:walls.map},midPanes:{value:walls.glow},uHome:windows.home,uShop:windows.shop,uOffice:windows.office}:{})
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
${head}
${ground?'attribute vec4 midTint;varying float vMidLand;varying vec3 vMidUv;uniform float uSnow;uniform float uAutumn;':''}
${houses?'attribute vec4 midTint;attribute vec4 midWall;attribute vec4 midHouse;varying vec4 vMidWall;varying float vMidSeed;':''}
${trees?'attribute vec4 midTree;attribute vec4 midCrown;uniform float uSnow;uniform float uAutumn;varying float vMidBare;':''}
${glsl}`).replace('#include <beginnormal_vertex>',trees?`
  // The crown: rings round its stem (position: the way out, the ring's share of the height, its share of the width; normal.x: a conifer's share).
  float midEver=step(.5,midCrown.w),midWide=(midCrown.w-midEver*.50196)*${F(WIDE*2)}/${F(REACH)};
  vec3 objectNormal=normalize(vec3(position.x,mix((position.y-.62)*2.2,.45,midEver),position.z)+vec3(0.,1e-3,0.));`:'#include <beginnormal_vertex>').replace('#include <begin_vertex>',trees?`
  float midAcross=mix(normal.y,normal.x,midEver),midRise=mix(position.y,normal.z,midEver);
  vec3 transformed=midTree.xyz+vec3(position.x*midAcross*midWide,midRise*midTree.w,position.z*midAcross*midWide);`:'#include <begin_vertex>').replace('#include <project_vertex>',`${ground?`
  // B2422: a square of the country is a little higher or lower than the full tile it meets: it dips under that one's edge, as the skyline's ground does.
  // And a wood comes down there from the height of its lid, or one would look in under it.
  float midLand=step(${F(REACH*1.5)},modelMatrix[0][0]);
  float midTall=step(.1,midTint.w)*step(midTint.w,.49);
  if(midLand>.5&&midTint.w+midTall>.9){vec2 midAt0=(modelMatrix*vec4(transformed,1.)).xz,midTo=vec2(mix(1.,8.,midTall),0.);float midBy=max(max(skyStands(midAt0+midTo.xx),skyStands(midAt0-midTo.xx)),max(skyStands(midAt0+vec2(midTo.x,-midTo.x)),skyStands(midAt0+vec2(-midTo.x,midTo.x))));
    transformed.y-=mix(max(skySeam.x,1.2),7.5,midTall)*midBy*(1.-smoothstep(skyZone.x,skyZone.y,distance(midAt0,cameraPosition.xz)))/modelMatrix[1][1];}
`:''}#include <project_vertex>
  vSkyDepth=-mvPosition.z;
#ifdef MID_GROUND
  float skyNear=skySqueeze(vSkyDepth*(midTint.w<.1?.985:1.),fogFar); // a road lies over its ground: nearer by more than the depth's step there
#else
  float skyNear=skySqueeze(vSkyDepth,fogFar);
#endif
  vec4 skyMv=mvPosition;skyMv.xyz*=vSkyDepth>1.?skyNear/vSkyDepth:1.;
  vec4 skyClip=projectionMatrix*skyMv;
  gl_Position=vec4(gl_Position.xy,skyClip.z/skyClip.w*gl_Position.w,gl_Position.w);
  vec3 midPlace=(modelMatrix*vec4(transformed,1.)).xyz;
#if defined(MID_HOUSES)
  midPlace=(modelMatrix*vec4(midHouse.xyz,1.)).xyz;vMidColour=midTint.rgb;vMidWall=midWall;vMidSeed=fract(midPlace.x*.01371+midPlace.z*.02913)*61.+midWall.z*7.;vMidUp=0.;
#elif defined(MID_TREES)
  midPlace=(modelMatrix*vec4(midTree.xyz,1.)).xyz;
  vMidUp=objectNormal.y;
  float midOwn=fract(sin(dot(floor(midPlace.xz*4.),vec2(12.9898,78.233)))*43758.5);
  vMidColour=midCrown.rgb*(.72+.4*position.y);
  vMidColour=mix(vMidColour,mix(vec3(.42,.2,.03),vec3(.3,.09,.02),midOwn),uAutumn*(1.-midEver)*.8);
  vMidBare=uSnow*(1.-midEver);
  vMidColour=mix(vMidColour,vec3(.13,.105,.09),vMidBare);
#else
  vMidLand=midLand*step(.9,midTint.w);vMidUp=1.;vMidColour=midTint.rgb;vMidUv=vec3((position.xz*${F(REACH)}/mix(${F(LEVELS[0].tiles*TILE)},${F(LEVELS[1].tiles*TILE)},midLevel))+.5,step(.9,midTint.w));
  if(midTint.w>.1&&midTint.w<.9){ // B2422: what stands on it in its own colour (far-make-rules.js): the lid of a wood, a house far off; coloured as the crowns are
    float midBare=1.-clamp((midTint.w-.251)/.251,0.,1.);vMidUp=midTint.w<.49?-1.:0.; // below 0: a wood
    vMidColour=mix(vMidColour,vec3(.36,.145,.025)*(.5+length(vMidColour)),uAutumn*midBare*.8);
    vMidColour=mix(vMidColour,vec3(.1,.085,.075),uSnow*midBare*.8);
    vMidColour=mix(vMidColour,vec3(.8,.84,.9),uSnow*(1.-.6*midBare)*.5*smoothstep(.3,.9,objectNormal.y));
  }
#endif
  vSkyAt=midPlace.xz;
  // Whose pixel it is goes by the 600 m it stands on: a square of level 0 is one of them, one of level 1 has four and stays inside its own.
  // (B2422: one of the country is twice as wide, its numbers stretched as much.)
  vec2 midHalf=vec2(mix(${F(LEVELS[0].tiles*TILE/2)},${F(LEVELS[1].tiles*TILE/2)},midLevel)*modelMatrix[0][0]/${F(REACH)}-1.);vMidAt=clamp(vSkyAt,modelMatrix[3].xz-midHalf,modelMatrix[3].xz+midHalf);
#ifdef MID_GROUND
  vSkyTaken=0.;
#else
  vSkyTaken=skyStands(vSkyAt)>.5?skyTaken(midPlace):2.;
#endif`)
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float fadeFrame;uniform float uSnow;uniform float uAutumn;uniform float skyNight;uniform float skyGround;uniform float midLevel;
varying float vSkyDepth;varying vec2 vSkyAt;varying float vSkyTaken;varying vec2 vMidAt;varying vec3 vMidColour;varying float vMidUp;
${sharesGLSL}
${ground?'uniform vec2 skySeam;varying float vMidLand;uniform sampler2D midPicture;varying vec3 vMidUv;uniform sampler2D waves;uniform vec4 waterState;uniform float time;':''}
${trees?'varying float vMidBare;':''}
${houses?`uniform sampler2D midWalls;uniform sampler2D midPanes;uniform float uHome;uniform float uShop;uniform float uOffice;varying vec4 vMidWall;varying float vMidSeed;
const vec4 midRows[${STRIPS}]=vec4[${STRIPS}](${facadeRows(STRIPS).map(r=>`vec4(${F(r[0])},${F(r[1])},${F(r[2])},${F(r[3]??1)})`).join(',')});
float midSeed(float col,float room){ // lit-windows.js windowSeed
  uint h=(uint(int(col))*0x9e3779b1u)^(uint(int(room))*0x85ebca77u);
  h^=h>>15u;h*=0x2c1b3c6du;h^=h>>12u;h*=0x297a2d39u;h^=h>>15u;
  return float(h>>8u)/16777216.;
}
${panes}`:''}
${glsl}`).replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  float midNoise=${noise()};vec2 midOwn=midShare(vMidAt);
  if(midLevel<.5?midNoise>=midOwn.x:midNoise<midOwn.x||midNoise>=midOwn.y)discard;
#ifdef MID_GROUND
  float midIn=vMidLand>.5?max(skySeam.y,20.):0.;
  if(vSkyDepth<skyZone.y&&skyStands(vSkyAt)>.5&&(midIn<=0.||skyStands(vSkyAt+midIn)*skyStands(vSkyAt-midIn)*skyStands(vSkyAt+vec2(midIn,-midIn))*skyStands(vSkyAt+vec2(-midIn,midIn))>.5)){float skyShare=smoothstep(skyZone.x,skyZone.y,vSkyDepth);
#else
  if(vSkyDepth<skyZone.y&&vSkyTaken<1.5){float skyShare=vSkyTaken*step(skyZone.x-(skyZone.y-skyZone.x)*${F(SQUEEZE.lead)},vSkyDepth);
#endif
    if(skyShare<=midNoise)discard;
  }
#ifdef MID_TREES
  // Bare in winter: a haze of twigs. By another pattern than the shares', or the two would meet in the same pixels.
  if(vMidBare>0.&&fract(midNoise*7.31+.37)<vMidBare*.45)discard;
#endif`).replace('#include <color_fragment>',ground?`#include <color_fragment>
  vec4 midGround=texture2D(midPicture,vMidUv.xy);vec3 midPaint=vMidColour;
  if(vMidUp<-.5){ // crowns some 7 m wide, each rounded and of a colour of its own with the shade between them; where they are smaller than a pixel, their mean; under snow only their shade is left
    vec2 midCrowns=vSkyAt/7.,midBase=floor(midCrowns-.5);float midNear=9.,midWhich=0.;vec2 midOff=vec2(0.);
    for(int i=0;i<4;i++){vec2 cell=midBase+vec2(float(i%2),float(i/2)),own=vec2(skyHash(vec3(cell,3.)),skyHash(vec3(cell,7.))),off=midCrowns-cell-.1-own*.8;float far2=dot(off,off);if(far2<midNear){midNear=far2;midOff=off;midWhich=own.x;}}
    // Not fwidth(midCrowns): a world place far from the map's middle is known to 8 mm only (B2423); the place from the camera is exact.
    float midFine=1.-smoothstep(.35,1.1,max(length((vec4(dFdx(vViewPosition),0.)*viewMatrix).xz),length((vec4(dFdy(vViewPosition),0.)*viewMatrix).xz))/7.),midLit=max(.45,1.2-1.25*midNear+.4*dot(midOff,vec2(.5,-.6)));
    midPaint=vMidColour*mix(vec3(1.),mix(midLit,.55+.45*midLit,uSnow)*mix(mix(vec3(.5,.66,.95),vec3(1.34,1.24,1.1),step(.5,midWhich)),vec3(.84+.2*midWhich),uSnow*.9),midFine);
  }
  float midSea=vMidUv.z*(1.-smoothstep(.03,.085,midGround.a)),midLies=mix(.27,midGround.a,vMidUv.z);
  diffuseColor.rgb=mix(midPaint,midGround.rgb,vMidUv.z);
  diffuseColor.rgb+=uAutumn*vMidUv.z*max(diffuseColor.g-max(diffuseColor.r,diffuseColor.b),0.)*${V(AUTUMN)}; // winter.js ground
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9)*(.86+.3*dot(diffuseColor.rgb,vec3(.3,.59,.11))),uSnow*max(vMidUp,0.)*min(midLies*1.65,.4+midLies*.46)*(1.-midSea));`:houses?`#include <color_fragment>
  float midKind=floor(vMidWall.w*${F(KINDS)}+.5),midPane=0.,midSoft=1.;vec2 midWallAt=vMidWall.xy*${F(TURNS)};
  float midStorey=max(0.,midWallAt.y-1e-3);
  vec2 midTexel=vec2(512.,${F(.96*128)}),midX=dFdx(midWallAt)*midTexel,midY=dFdy(midWallAt)*midTexel;
  vec3 midFace=vec3(midWallAt,midKind>${F(125.5)}&&midKind<126.5?1.:0.);float midGlass=skyPane(midFace);
  diffuseColor.rgb=vMidColour;
  if(midKind<125.5){
    // The walls' own picture (facades.js), a storey of it at a time: read no smaller than one point a strip, and never over the strip's edge.
    float lod=clamp(.5*log2(max(max(dot(midX,midX),dot(midY,midY)),1e-6))-.35,0.,7.),rim=min(.5,.5*exp2(ceil(lod))/128.);
    vec2 at=vec2(midWallAt.x,1.-(midKind+clamp(.98-.96*fract(midStorey),rim,1.-rim))/${F(STRIPS)});
    diffuseColor.rgb*=textureLod(midWalls,at,lod).rgb;
    midPane=textureLod(midPanes,at,lod).r;midSoft=smoothstep(5.,6.5,lod);
  }else if(midKind<126.5)diffuseColor.rgb=mix(diffuseColor.rgb,${V(GLASS)},${F(GLASS_SHARE)}*midGlass*step(.0002,vMidWall.z));
  else diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),uSnow*.9*smoothstep(.55,.8,abs((vec4(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),0.)*viewMatrix).y)));`:`#include <color_fragment>
  diffuseColor.rgb=mix(vMidColour,vec3(.8,.84,.9),uSnow*(1.-vMidBare)*.45*smoothstep(.2,.7,vMidUp));`).replace('#include <opaque_fragment>',ground?`#include <opaque_fragment>
#ifdef USE_FOG
  if(midSea>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,farWater(waves,vSkyAt,normalize(vAerialWay),time,waterState.x,waterState.y),midSea);
#endif`:'#include <opaque_fragment>').replace('#include <fog_pars_fragment>',ground?'#include <fog_pars_fragment>\n'+farShader:'#include <fog_pars_fragment>').replace('#include <fog_fragment>',`
  // The skyline's haze (skyline.js), so that a square goes over into it without an edge.
#ifdef MID_GROUND
  float skyH=skyHaze(vSkyDepth,fogNear,fogFar,${F(HAZE.land)},skyGround);vec3 skyAir=vec3(1.);
#else
  float skyH=skyHaze(vSkyDepth,fogNear,fogFar,0.,0.),skyLit=skyH;
  float midOut=smoothstep(skyZone.y,skyZone.y+1500.,vSkyDepth); // near by these are houses in the light, not yet a silhouette
  skyH=1.-(1.-skyH)*(1.-${F(HAZE.shade)}*midOut*(1.-smoothstep(.15,.6,dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722)))));
  vec3 skyAir=mix(vec3(1.),${V(BLUE)},smoothstep(skyZone.x,skyZone.x+${F(BLUE_OVER)},vSkyDepth)*midOut);
#endif
  vec3 skyFog=fogColor;gl_FragColor.rgb*=skyAir;
  if(aerialTone.x>0.){gl_FragColor.rgb=aerialHaze(gl_FragColor.rgb,vAerialWay,fogFar);skyFog=aerialSky(vAerialWay);}
  gl_FragColor.rgb=mix(gl_FragColor.rgb,skyFog,skyH);
#ifdef MID_HOUSES
  if(uHome+uShop+uOffice>0.&&vMidWall.z>.0002){
    if(midKind<125.5){
      float room=1.+mod(floor(vMidWall.z*${F(ROOMS)}+.5)-1.+floor(midStorey),${F(STOREYS)});vec4 rows=midRows[int(midKind)];
      float col=floor(midWallAt.x*4.*rows.w),share=dot(rows.xyz,vec3(uHome,uShop,uOffice))*(.65+.7*midSeed(-7.,room)),tone=midSeed(col+7919.,room);
      vec3 light=rows.z>rows.x+rows.y?mix(vec3(1.,.9,.72),vec3(1.,.76,.44),tone):tone>.94?vec3(.3,.46,.8):tone>.8?vec3(.95,.88,.74):mix(vec3(1.,.5,.16),vec3(1.,.7,.34),tone/.8);
      // Smaller than a pixel they are their mean, and nothing flickers.
      gl_FragColor.rgb+=mix(light*step(midSeed(col,room),share)*(.5+.35*fract(tone*31.7)),vec3(1.,.68,.35)*min(share,1.)*.68,midSoft)*midPane*(1.-.7*skyLit*skyLit);
    }else{
      vec2 cell=skyCell(midFace),id=floor(cell);
      float on=mix(step(skyHash(vec3(id,vMidSeed)),skyNight)*step(.5,id.y),skyNight*.85,smoothstep(.3,.8,max(fwidth(cell.x),fwidth(cell.y))))*midGlass;
      gl_FragColor.rgb+=vec3(1.,.74,.42)*on*${F(WINDOW.lit)}*(1.-.7*skyLit*skyLit);
    }
  }
#endif`)
  }
  m.customProgramCacheKey=()=>'b2154-'+kind
  return m
}
// A crown for all the trees of a square: rings of five round the stem. position: the way out (x, z) and the ring's height in the tree (y); normal: how wide it is
// there in a conifer (x) and in a broad-leaved tree (y), and its height there in a conifer (z). The shader makes the one or the other of it.
// The first and the last ring may be a point (width 0).
function crown(rings,n=5){
  const pos=[],nor=[],index=[],first=[]
  rings.forEach(([y,wide,cone,rise],k)=>{
    const many=wide?n:1;first.push(pos.length/3)
    for(let i=0;i<many;i++){const a=(i+k*.5)/n*Math.PI*2;pos.push(Math.cos(a)*+!!wide,y,Math.sin(a)*+!!wide);nor.push(cone,wide,rise)}
  })
  for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
    const low=q=>first[k-1]+(rings[k-1][1]?q%n:0),up=q=>first[k]+(rings[k][1]?q%n:0)
    if(rings[k][1])index.push(up(i),up(i+1),low(i+(rings[k-1][1]?1:0)))
    if(rings[k-1][1])index.push(low(i),up(i),low(i+1))
  }
  return {position:new T.Float32BufferAttribute(pos,3),normal:new T.Float32BufferAttribute(nor,3),index:new T.Uint16BufferAttribute(index,1)}
}
// [height, width; as a conifer: width, height]
// The third: the country's level 1 (B2422), of three sides.
const CROWNS=[[[.22,.62,1,.12],[.58,1,.6,.45],[1,0,0,1]],[[.2,0,0,.12],[.55,1,1,.2],[1,0,0,1]],[[.2,0,0,.12],[.55,1.15,1.15,.2],[1,0,0,1]]]

const files=new Map() // 'level/a_b' => {level, a, b, squares: null while it is on its way, stop}
const squares=new Map() // 'level/a_b' => {meshes, x, z, there}
const inks=[],own={},shapes=[],coming=[],fresh=new Set() // coming: [its file, square] still to be made; fresh: those made that are not on the card yet
let anew=true // whether what is drawn is to be looked through again
let index=null,country=null,asked=false,up=0,on=false,last=0,looked=-1e9,rested=0,under=null,at={x:0,z:0,up:0},speed={x:0,y:0,z:0},rise=null,count=0
const moving=velocity(),sent={made:0,files:0,bytes:0,raw:0,card:0}

async function begin(){
  asked=true
  let city=null,far=null
  try{const r=await fetch('/middle/index.json');if(r.status===200){const {format,files}=await r.json();if(readable(format))city=files}}catch(e){console.warn('middle',e.message)}
  try{const r=await fetch('/far/index.json');if(r.status===200){const c=await r.json();if(c.format===COUNTRY)far={name:c.name,has:marks(c)}}}catch(e){console.warn('far',e.message)}
  index=city||far&&{};country=far // both at once: which ground is the city's has to be known before the country's squares are made
}
// B2422: the rest of Estonia (docs/far-country.md): squares that a worker makes, each as if it were a file of one: at level 0 as much ground as a file here,
// at level 1 a block of the packed country, 2 x 2 of them. Where the city has a file the country has nothing.
const WIDE_LAND=[1,2],own0=(a,b)=>!!index?.[nameOf(0,a,b)]||!!index?.[nameOf(1,a,b)]
const landHas=(level,a,b)=>{
  if(!country)return false
  if(!level){const [p,q]=quarterOf(a,b);return country.has(p,q)&&!own0(a,b)}
  return country.has(a,b)&&[0,1,2,3].some(k=>!own0(a*2+k%2,b*2+(k>>1)))
}
async function grow(level,a,b){
  const key='c'+nameOf(level,a,b),f={level,a,b,land:true,squares:null,stop:{abort(){}}};files.set(key,f);count++
  const [p,q,quarter]=level?[a,b,0]:quarterOf(a,b),skip=level?[0,1,2,3].filter(k=>own0(a*2+k%2,b*2+(k>>1))):[]
  const s=await farSquare({url:`/far/${country.name}/${p}_${q}`,a:p,b:q,level,quarter,skip});count--
  if(files.get(key)!==f)return
  if(!s){f.failed=performance.now();f.squares=[];return}
  s.key=key;f.squares=[s];sent.made++;coming.push([f,s])
}
const has=(level,a,b)=>!!index?.[nameOf(level,a,b)]
async function load(level,a,b){
  const key=nameOf(level,a,b),stop=new AbortController(),f={level,a,b,squares:null,stop};files.set(key,f);count++
  try{
    const r=await fetch(`/middle/${key}.${index[key]}.mid`,{signal:stop.signal,priority:'low'});if(!r.ok)throw Error(r.status)
    const bytes=await r.arrayBuffer()
    sent.files++;sent.raw+=bytes.byteLength;sent.bytes+=+r.headers.get('content-length')||0
    if(files.get(key)!==f)return
    f.squares=decode(bytes).squares;for(const q of f.squares){q.key=keyOf(level,q);coming.push([f,q])}
  }catch(e){if(files.get(key)===f){f.failed=performance.now();f.squares=[]}if(e.name!=='AbortError')console.warn('middle',key,e.message)}
  finally{count--}
}
// Numbers that are on the card are not kept here too: the browser has the file, should the graphics be lost. All of a file's are views of the
// one buffer it came in, so none of them may stay behind. Whether they are there is asked of the renderer: a thing whose program is still
// being built is left out of the picture (patient.js), and three.js calls its onAfterRender all the same.
const crowns=new Set(),loaded=new WeakSet() // the crowns' own corners, which all squares share; what the card has got
const noted=a=>{if(renderer.isWebGLRenderer)a.onUpload(()=>loaded.add(a));return a}
const onCard=a=>renderer.isWebGLRenderer?loaded.has(a):renderer.store.has(a)
function settled(q){
  if(!q.whole||!loaded.has(q.map))return false
  const all=q.meshes.flatMap(o=>[...Object.values(o.geometry.attributes),o.geometry.index]).filter(a=>!crowns.has(a))
  if(!all.every(onCard))return false
  for(const a of all)a.array=new a.array.constructor(0)
  q.map.image.data=null;q.map.source.dataReady=false
  for(const o of q.meshes)delete o.userData.anyway
  return q.there=true
}
// To the card before anything is drawn with it. (WebGL has no way to: there it goes with the thing's first drawing.)
const early=(a,type=1)=>{if(!renderer.isWebGLRenderer)renderer.store.buffer(a,null,type===2)}
function shape(data,size,names,list){ // data: {square, part}, or nothing for the trees
  const g=list??new T.BufferGeometry()
  for(const [to,array,n] of names){sent.card+=array.byteLength;const a=list?new T.InstancedBufferAttribute(array,n,true):new T.BufferAttribute(array,n,true);g.setAttribute(to,noted(a))}
  if(!list){const all=indexes(data.square,data.part);sent.card+=all.byteLength;g.setIndex(noted(new T.BufferAttribute(all,1)))}
  // Its bounds come with the file: none of its corners are gone through here.
  const half=size.half/size.stretch,low=size.low/size.stretch,high=size.high/size.stretch
  g.boundingBox=new T.Box3(new T.Vector3(-half,low,-half),new T.Vector3(half,high,half));g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
  return g
}
// Made in pieces, so that no picture has a whole square to take: 0.4 MB, three things to be drawn for the first time, a picture and its smaller ones.
// Says after each piece how many bytes went, or Infinity: a thing was put up to be drawn, enough for this picture.
const PIECE=1.3e5
function* put(q,s){
  s.made??=0;const {level,half}=q,stretch=s.stretch||REACH,size={half:half+30,low:s.low,high:s.high,stretch}
  const mesh=(g,m,name)=>{
    const o=new T.Mesh(g,m);o.position.set(s.x,s.y,s.z);o.scale.setScalar(stretch);o.updateMatrixWorld();o.matrixAutoUpdate=false
    o.frustumCulled=o.castShadow=o.receiveShadow=false;o.userData.byBox='sides';o.visible=false;o.name=name;scene.add(o);q.meshes.push(o)
    // Each is drawn once, with no pixel of its own yet, and so is ready.
    o.userData.anyway=true;anew=true
  }
  function* toCard(g){
    const all=Object.values(g.attributes).filter(a=>!crowns.has(a));if(!crowns.has(g.index))all.push(g.index)
    for(const a of all){early(a,a===g.index?2:1);yield a.array.byteLength}
  }
  const map=q.map=new T.DataTexture(s.picture,s.size,s.size,T.RGBAFormat);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true;map.onUpdate=()=>loaded.add(map)
  sent.card+=s.picture.byteLength*4/3
  renderer.initTexture(map);yield s.picture.byteLength
  let g=shape({square:s,part:'ground'},size,[['position',s.ground.position,4],['normal',s.ground.normal,4],['midTint',s.ground.tint,4]]);yield* toCard(g)
  // A material for each picture, the program is one; those of squares gone are used again.
  q.ink=inks[level]?.pop()||look('ground',level);q.ink.userData.picture.value=map
  mesh(g,q.ink,'Keskmine maapind');yield Infinity
  if(s.houses.count){
    g=shape({square:s,part:'houses'},size,[['position',s.houses.position,4],['midTint',s.houses.tint,4],['midWall',s.houses.wall,4],['midHouse',s.houses.house,4]]);yield* toCard(g)
    mesh(g,own['houses'+level]??=look('houses',level),'Keskmised majad');yield Infinity
  }
  if(s.trees.count){
    g=new T.InstancedBufferGeometry();const {position,normal,index}=shapes[level+s.made]??=crown(CROWNS[level+s.made],level+s.made>1?3:5);g.setAttribute('position',position);g.setAttribute('normal',normal);g.setIndex(index);for(const a of [position,normal,index])crowns.add(a);g.instanceCount=s.trees.count
    shape(null,size,[['midTree',s.trees.tree,4],['midCrown',s.trees.crown,4]],g);yield* toCard(g)
    mesh(g,own['trees'+level]??=look('trees',level),'Keskmised puud');yield Infinity
  }
  delete s.picture;delete s.ground;delete s.houses;delete s.trees
  q.whole=true
}
// What is being made: {q, piece}. A picture's share of it.
let making=null
function further(){
  for(let went=0;went<PIECE;){
    if(!making){
      const next=coming.shift();if(!next)return
      const [f,s]=next;if(files.get((f.land?'c':'')+nameOf(f.level,f.a,f.b))!==f)continue
      const q={level:f.level,x:s.x,z:s.z,y:s.y,half:f.land?FILE*TILE*WIDE_LAND[f.level]/2:LEVELS[f.level].tiles*TILE/2,meshes:[],map:null,ink:null,there:false,whole:false}
      squares.set(s.key,q);fresh.add(q);making={q,piece:put(q,s)}
    }
    const {done,value}=making.piece.next()
    if(done)making=null;else went+=value
  }
}
function drop(key){
  const f=files.get(key);if(!f)return
  f.stop.abort();files.delete(key);anew=true
  for(const s of f.squares||[]){
    const k=s.key,q=squares.get(k);if(!q)continue
    squares.delete(k);fresh.delete(q);if(making?.q===q)making=null
    for(const o of q.meshes){
      scene.remove(o)
      // The crown's own corners are all the squares'.
      const g=o.geometry;if(g.isInstancedBufferGeometry){g.deleteAttribute('position');g.deleteAttribute('normal');g.index=null}
      g.dispose()
    }
    q.map?.dispose();if(q.ink){q.ink.userData.picture.value=null;(inks[f.level]??=[]).push(q.ink)}
  }
}
const keyOf=(level,s)=>{const n=LEVELS[level].tiles*TILE;return level+'/'+Math.floor((s.x+TILE/2)/n)+'_'+Math.floor((s.z+TILE/2)/n)}
// The country's square that the 600 m (level 0) or 1200 m (level 1) a, b lie in.
const landAt=(level,a,b)=>squares.get('c'+nameOf(level,a>>1,b>>1))
const isLand=(a,b)=>!!country&&!own0(a>>1,b>>1)
const ready=(level,a,b)=>!!((level?own0(a,b):own0(a>>1,b>>1))?on&&squares.get(level+'/'+a+'_'+b):landOn&&landAt(level,a,b))?.there
function clear(){for(const key of [...files.keys()])drop(key);coming.length=0;stands.fill(0);goal.fill(0);if(shares.value)shares.value.needsUpdate=true}

// B2422: how open the view is round one on the ground, on the two sharpest tiers; on the others it sleeps there as before.
const ways=new Uint8Array(RAYS);let way=0,open=0,aloft=false,landOn=false
function lookRound(c){
  if((G.quality||0)>1){open=0;return}
  for(let n=0;n<2;n++,way=(way+1)%RAYS){const free=+freeWay(G.solids||[],c.x,c.y,c.z,...rayOf(way));open+=free-ways[way];ways[way]=free}
}
// What is asked for, let go and aimed at: five times a second.
function choose(now,quality){
  if(on)for(const [level,a,b] of wanted(at,speed,quality,has)){
    if(count>=ATONCE)break
    const key=nameOf(level,a,b),f=files.get(key);if(!f)load(level,a,b);else if(f.failed&&now-f.failed>15000)files.delete(key)
  }
  const reach=reachOf(at.up,G.quality)
  if(landOn)for(const [level,a,b] of wanted(at,speed,reach,landHas,WIDE_LAND)){
    if(count>=ATONCE)break
    const key='c'+nameOf(level,a,b),f=files.get(key);if(!f)grow(level,a,b);else if(f.failed&&now-f.failed>15000)files.delete(key)
  }
  if(on)rested=0;else rested||=now
  for(const [key,f] of files)if(f.land?spare(at,speed,reach,f.level,f.a,f.b,WIDE_LAND[f.level]):rested&&now-rested>20000||spare(at,speed,quality,f.level,f.a,f.b))drop(key)
  const city=farOf(quality);aims(at,quality,ready,goal,(a,b)=>isLand(a,b)?reach:city)
}
// Whether the middle level has the whole picture of a tile: only then may the full one be left out.
full.covered=(x,z)=>stands[slot(cellOf(x),cellOf(z))+1]>=1
const order=[],far2=q=>(q.x-at.x)**2+(q.z-at.z)**2
// Which are drawn, and in what order.
function arrange(){
  order.length=0;anew=false
  for(const q of squares.values()){
    let share=0
    const a0=cellOf(q.x-q.half+1),b0=cellOf(q.z-q.half+1),n=Math.round(q.half*2/(LEVELS[0].tiles*TILE))
    for(let b=b0;b<b0+n;b++)for(let a=a0;a<a0+n;a++){const k=slot(a,b);share=Math.max(share,q.level?stands[k+1]-stands[k]:stands[k])}
    // One that is not there yet is drawn all the same, with no pixel of its own: so it gets there.
    const show=share>0||!q.there
    for(const o of q.meshes)o.visible=show
    if(show)order.push(q)
  }
  // The ground first, then the houses, the farthest square first: far off a step of the depth is some metres.
  order.sort((p,q)=>far2(q)-far2(p))
  for(let k=0;k<order.length;k++)for(let part=0;part<order[k].meshes.length;part++)order[k].meshes[part].renderOrder=part?-1000+k:-2000+k
}
// After the skyline (506), before the picture.
if(middleOn)onFrame(507,()=>{
  const now=performance.now(),dt=Math.min(.1,(now-last)/1000),c=camera.position,city=!!town&&p?.room==='city'&&!w?.game;last=now
  if(!shares.value){const t=shares.value=new T.DataTexture(stands,SHARES,SHARES,T.RGFormat,T.FloatType);t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true}
  if(city&&!asked)begin()
  // B2422: in the country the fog lies further out once its squares stand round one, and comes in again before the city.
  const clear=+(city&&landOn&&!!under?.there&&isLand(cellOf(c.x),cellOf(c.z)));if(sight.land!==clear)sight.land+=Math.max(-dt/3,Math.min(dt/3,clear-sight.land))
  if(!city||!index||!atlas()){for(const q of squares.values())for(const o of q.meshes)o.visible=false;full.reach=Infinity;anew=true;return}
  const [vx,vz]=moving(c.x,c.z,now)
  if(!rise)rise={y:c.y,at:now}
  else if(now-rise.at>50){speed.y+=((c.y-rise.y)/(now-rise.at)*1000-speed.y)*Math.min(1,(now-rise.at)/300);rise.y=c.y;rise.at=now}
  speed.x=vx;speed.z=vz
  if(now-looked>200){under=squares.get('0/'+cellOf(c.x)+'_'+cellOf(c.z))||landAt(0,cellOf(c.x),cellOf(c.z));anew=true}
  if(town.current(c.x,c.z)?.built)up=c.y-town.height(c.x,c.z);else if(under)up=c.y-under.y
  if(now-looked>200)lookRound(c)
  at.x=c.x;at.z=c.z;at.up=Math.max(0,up);aloft=awake(up,Math.hypot(vx,vz),aloft);on=aloft||awake(0,0,on,open);landOn=!!country&&(on||isLand(cellOf(c.x),cellOf(c.z)))
  if(now-looked>200){looked=now;choose(now,aloft?G.quality||0:'ground')}
  further()
  if(fade(stands,goal,dt))shares.value.needsUpdate=anew=true
  for(const q of fresh)if(settled(q)){fresh.delete(q);anew=true}
  if(anew)arrange()
  // With the middle level under one the full tiles can be left out where they would only be behind (city.js).
  full.reach=(on||landOn)&&under?.there?fullReach(up,speed,full.reach):Infinity
})
if(middleOn)onSetup(()=>renderer.domElement.addEventListener('webglcontextrestored',clear))
testApi({middle:{get on(){return on},get land(){return landOn},get up(){return up},get open(){return open},get speed(){return speed},get reach(){return full.reach},files,squares,sent,stands,get index(){return index},clear,
  get pending(){return count+[...files.values()].reduce((n,f)=>n+(f.squares||[]).filter(s=>!squares.get(s.key)?.there).length,0)},
  get drawn(){const out={draws:0,triangles:0};for(const q of squares.values())for(const o of q.meshes)if(o.visible){out.draws++;out.triangles+=o.geometry.index.count/3*(o.geometry.instanceCount<1e9?o.geometry.instanceCount:1)}return out}}})
