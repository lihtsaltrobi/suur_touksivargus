// B1244: wet streets, roofs and wall feet in the shared materials' shaders (wet-rules.js has the numbers). One set of
// uniforms for all of them: the city's wetness and the drying sun (puddle.js sets them every frame from the shared
// weather), the sky the wet surfaces mirror, and what the season lets show. No textures, meshes or draws of its own:
// the high and low spots that dry first and last are a world-placed noise, the sun is the sun's own shadow map.
import {T} from './art.js'
import {glsl,gates,GROUPS} from './wet-rules.js'
import {now} from './season.js'
import {STREET} from './wet-reflect-rules.js'
import {change} from './material-variety-rules.js'
import {street} from './street-mirror.js'
import {mirrorGlsl,DIM,FILM} from './street-mirror-rules.js'

const g=gates(now.season)
// state.x the city's wetness 0..1 (grip-rules.js), state.y the sun that dries what it falls on (daylight × clear sky).
export const wet={
  state:{value:new T.Vector2(0,0)},
  sky:{value:new T.Color(0)},
  // B1262: the top of the sky they mirror, and how much of the street round the camera is walled in by houses
  // (wet-reflect.js), whose walls the low part of the mirrored sky shows.
  zenith:{value:new T.Color(0)},
  built:{value:0},
  // B1208: how much of this hand-made mirror stays when the environment map mirrors the sky as well (skylight.js).
  mirror:{value:1},
  // B1208: how much of the environment map's sky a soaked surface mirrors when seen from above (skylight-rules.js wetEnv).
  env:{value:1},
  // B1742: how rough a wet surface stays at least, from dusk on (wet-rules.js calm; puddle.js).
  calm:{value:0},
  dark:{value:new T.Vector4(...GROUPS.map(k=>g.dark[k]))},
  gloss:{value:new T.Vector4(...GROUPS.map(k=>g.gloss[k]))}
}
// Which group (road, walk, roof, wall: wet-rules.js GROUPS) a fragment belongs to, as weights, and its gutter, the
// share of the wet it may show (mask) and of the gloss (shine).
const GROUP={
  // streets.js roadPaint: the winter.js road patch's vSlush tells the part of the street (-1..1 across a carriageway,
  // 3 a marking, 4.05..4.55 a kerb, 5..5.5 a pavement, 6.2 a dropped kerb, 7 a cycle path, 9 rails) and vPaving what
  // a paved street is made of (1..3 concrete, pavers and sett, 4..7 loose ground; asphalt has none).
  road:`
    float wetA=abs(vSlush);
    if(wetA<1.5){
      if(vPaving>.5){wetGroup=vec4(0,1,0,0);if(floor(vPaving+.5)>3.5){wetShine=mix(wetLoose,1.,gPool);wetGroup=vec4(gPool,1.-gPool,0,0);wetGutter=gPool;}}
      // The gutter along the kerb holds the water longest.
      else{wetGroup=vec4(1,0,0,0);wetGutter=smoothstep(.86,.99,wetA);}
    }else if(vSlush<3.8||(vSlush>6.5&&vSlush<8.))wetGroup=vec4(1,0,0,0);
    else wetGroup=vec4(0,1,0,0);
    // B1668: under winter's snow only what winter.js calls wet (snowWet: the wheel tracks, the trodden lanes) shines.
    wetMask*=mix(1.,snowWet,uSnow);`,
  // B1276: the tiles' ground is wet where it is an old town's stone (winter.js gStone), like the cobbled streets in it.
  ground:`wetGroup=vec4(0,gStone,0,0);`,
  // Walls and roofs (facades.js, oldtown.js, townhouse.js, facade-kits.js): what faces the sky is a roof; an upright
  // face is wet only in the splash zone over its foot, which grime.js's attribute gives (none known: dry).
  building:`
    float wetRoof=smoothstep(.35,.6,vWetUp);
    wetGroup=vec4(0,0,wetRoof,1.-wetRoof);
    wetMask=wetRoof+(1.-wetRoof)*step(abs(vWetUp),.5)*vWetFoot.y*wetSplash(vWetAt.y-vWetFoot.x,wetValue(vWetAt.xz*1.3+7.));`
}
// B1262: how much of the mirrored ray meets a wall (wetWall), from its world direction wetR and rise wetE. On the
// carriageway the street's own cross section (vSlush, -1..1, whose screen-space change gives the across direction and
// the half width) tells how far the ray runs before it is under the wall on its side (wet-reflect-rules.js walled); off
// it, and on the roofs, only the low part of the sky is walls.
const n=v=>(+v).toFixed(4)
const WALL=n(STREET.wall),BRIGHTER=n(STREET.brighter)
const MIRROR={
  road:{
    // In the shader's uniform flow, where the screen-space changes are known.
    before:`vec2 wetPx=${change('x')}.xz,wetPy=${change('y')}.xz;float wetSx=dFdx(vSlush),wetSy=dFdy(vSlush),wetDet=wetPx.x*wetPy.y-wetPx.y*wetPy.x;
      vec2 wetAcross=abs(wetDet)>1e-8?vec2(wetSx*wetPy.y-wetPx.y*wetSy,wetPx.x*wetSy-wetPy.x*wetSx)/wetDet:vec2(0.);`,
    wall:`float wetG=length(wetAcross),wetL=length(wetR.xz);
        if(abs(vSlush)<1.2&&wetG>.02&&wetG<3.){
          float wetCos=dot(wetR.xz,wetAcross)/(wetL*wetG+1e-5);
          float wetRun=((wetCos>0.?1.-vSlush:1.+vSlush)/wetG+${n(STREET.pave)})/max(abs(wetCos),.03);
          wetWall=1.-smoothstep(.8,1.2,wetE/max(wetL,.001)*wetRun/${n(STREET.eaves)});
        }else wetWall=1.-smoothstep(.12,.35,wetE);`
  },
  ground:{before:'',wall:'wetWall=1.-smoothstep(.12,.35,wetE);'},
  building:{before:'',wall:'wetWall=1.-smoothstep(.1,.3,wetE);'}
}
// B1249: on the ground the mirrored ray meets the street itself where the panorama of the houses is there (street-mirror-
// rules.js); the made-up walls stay for the lower tiers. The water's film (FILM) is smoother than the road
// under it. wetStreet is read again where the sky's reflection comes in (skylight-rules.js).
const STREETS=kind=>kind==='building'?'':`if(cityOn>0.){
          wetStreet=streetMirror(vWetAt,normalize(vec3(wetR.x,max(wetR.y,.004),wetR.z)),min((roughnessFactor-skyEnvCalm)*${n(FILM)},.25));
          wetMirror=mix(uWetSky,uWetZenith,smoothstep(.05,.7,wetE))*(1.-wetStreet.a)+wetStreet.rgb*${n(DIM)};
        }`
// Where nothing gets wet nothing is worked out: the lawns.
const WHERE={ground:'&&gStone>.001'}
// On top of what the material's shader already does (snow, grime, lit windows), like arrival-fade.js.
export function wetted(material,kind){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.onBeforeCompile=function(s,renderer){
    before.call(this,s,renderer)
    Object.assign(s.uniforms,{uWet:wet.state,uWetSky:wet.sky,uWetZenith:wet.zenith,uWetBuilt:wet.built,uWetMirror:wet.mirror,uWetEnv:wet.env,uWetCalm:wet.calm,uWetDark:wet.dark,uWetGloss:wet.gloss},kind==='building'?null:street)
    const foot=s.vertexShader.includes('attribute vec2 grime')
    s.vertexShader='varying vec3 vWetAt;varying float vWetUp;varying vec2 vWetFoot;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      #ifdef USE_INSTANCING
      vec4 wetAt=modelMatrix*instanceMatrix*vec4(transformed,1.);vec3 wetN=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;
      #else
      vec4 wetAt=modelMatrix*vec4(transformed,1.);vec3 wetN=mat3(modelMatrix)*objectNormal;
      #endif
      vWetAt=wetAt.xyz;vWetUp=wetN.y/max(length(wetN),1e-4);
      vWetFoot=${foot?'vec2(grime.x,step(1e-6,abs(grime.x)+abs(grime.y)))':'vec2(0.)'};`)
    s.fragmentShader='#define SKY_ENV_WET\nuniform vec2 uWet;uniform vec3 uWetSky,uWetZenith;uniform float uWetBuilt,uWetMirror,uWetEnv,uWetCalm;uniform vec4 uWetDark;uniform vec4 uWetGloss;varying vec3 vWetAt;varying float vWetUp;varying vec2 vWetFoot;\n'+glsl+'\n'+(kind==='building'?'':'#define NEAR_OUTSIDE\n'+mirrorGlsl())+s.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      float wetSheen=0.,skyEnvWet=1.,skyEnvCalm=0.;vec4 wetStreet=vec4(0.);
      float wetPix=length(fwidth(vWetAt.xz)); // out here: a screen gradient inside a branch makes the compiler work out both its sides
      if(uWet.x>.001${WHERE[kind]||''}){
        vec4 wetGroup=vec4(0.);float wetGutter=0.,wetMask=1.,wetShine=1.;
        ${GROUP[kind]}
        float wetSun=0.;
        // Only while it dries by day: the sun's shadow map says what is sunlit.
        if(uWet.y>.01&&uWet.x<.999){
          float wetLit=1.;
          #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
          DirectionalLightShadow wetShadow=directionalLightShadows[0];
          wetLit=receiveShadow?getShadow(directionalShadowMap[0],wetShadow.shadowMapSize,wetShadow.shadowIntensity,wetShadow.shadowBias,wetShadow.shadowRadius,vDirectionalShadowCoord[0]):1.;
          #endif
          wetSun=uWet.y*wetLit;
        }
        float wetAmount=wetMask*wetLocal(uWet.x,wetSpot(wetNoise(vWetAt.xz,wetPix),wetSun,wetGutter));
        float wetGloss=dot(wetGroup,uWetGloss)*wetShine*wetAmount;
        diffuseColor.rgb*=1.-dot(wetGroup,wetDarkK*uWetDark)*wetAmount;
        float wetRough=min(roughnessFactor,dot(wetGroup,wetRoughK)),wetFar=wetGloss*wetGlossFade(length(vViewPosition));
        // B1742: rough to the lights by night, not to the sky it mirrors (skylight-rules.js skyEnvCalm).
        skyEnvCalm=(min(roughnessFactor,max(wetRough,uWetCalm))-wetRough)*wetFar;
        roughnessFactor=mix(roughnessFactor,wetRough,wetFar)+skyEnvCalm;
        wetSheen=dot(wetGroup,wetSheenK)*wetGloss;
        skyEnvWet=mix(1.,uWetEnv,clamp(wetGloss,0.,1.));
      }`)
      // The sky in the wet surface, the more the flatter one looks across it (the angle term of Schlick's Fresnel).
      // B1262: the sky by the mirrored ray's height (the fog's colour low, the top of the sky high) and, low down, the
      // street's walls, darker; how low the walls reach is kind's (MIRROR).
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      ${MIRROR[kind].before}
      if(wetSheen>0.){vec3 wetV=normalize(vViewPosition),wetR=(vec4(reflect(-wetV,normal),0.)*viewMatrix).xyz;
        float wetC=1.-clamp(dot(normal,wetV),0.,1.),wetC2=wetC*wetC,wetE=clamp(wetR.y,0.,1.),wetWall=0.;
        ${MIRROR[kind].wall}
        vec3 wetMirror=mix(mix(uWetSky,uWetZenith,smoothstep(.05,.7,wetE)),uWetSky*${WALL},wetWall*uWetBuilt);
        ${STREETS(kind)}
        totalEmissiveRadiance+=wetMirror*wetSheen*wetC2*wetC2*wetC*${BRIGHTER}*uWetMirror;}`)
  }
  material.customProgramCacheKey=()=>'b1249'+kind+key
  return material
}
