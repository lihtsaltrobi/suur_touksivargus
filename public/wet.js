// B1244: wet streets, roofs and wall feet in the shared materials' shaders (wet-rules.js has the numbers). One set of
// uniforms for all of them: the city's wetness and the drying sun (puddle.js sets them every frame from the shared
// weather), the sky the wet surfaces mirror, and what the season lets show. No textures, meshes or draws of its own:
// the high and low spots that dry first and last are a world-placed noise, the sun is the sun's own shadow map.
import {T} from './art.js'
import {glsl,gates,GROUPS} from './wet-rules.js'
import {now} from './season.js'

const g=gates(now.season)
// state.x the city's wetness 0..1 (grip-rules.js), state.y the sun that dries what it falls on (daylight × clear sky).
export const wet={
  state:{value:new T.Vector2(0,0)},
  sky:{value:new T.Color(0)},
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
      if(vPaving>.5){wetGroup=vec4(0,1,0,0);if(floor(vPaving+.5)>3.5)wetShine=wetLoose;}
      // The gutter along the kerb holds the water longest.
      else{wetGroup=vec4(1,0,0,0);wetGutter=smoothstep(.86,.99,wetA);}
    }else if(vSlush<3.8||(vSlush>6.5&&vSlush<8.))wetGroup=vec4(1,0,0,0);
    else wetGroup=vec4(0,1,0,0);`,
  // Walls and roofs (facades.js, oldtown.js, townhouse.js, facade-kits.js): what faces the sky is a roof; an upright
  // face is wet only in the splash zone over its foot, which grime.js's attribute gives (none known: dry).
  building:`
    float wetRoof=smoothstep(.35,.6,vWetUp);
    wetGroup=vec4(0,0,wetRoof,1.-wetRoof);
    wetMask=wetRoof+(1.-wetRoof)*step(abs(vWetUp),.5)*vWetFoot.y*wetSplash(vWetAt.y-vWetFoot.x,wetValue(vWetAt.xz*1.3+7.));`
}
// On top of what the material's shader already does (snow, grime, lit windows), like arrival-fade.js.
export function wetted(material,kind){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.onBeforeCompile=function(s,renderer){
    before.call(this,s,renderer)
    Object.assign(s.uniforms,{uWet:wet.state,uWetSky:wet.sky,uWetDark:wet.dark,uWetGloss:wet.gloss})
    const foot=s.vertexShader.includes('attribute vec2 grime')
    s.vertexShader='varying vec3 vWetAt;varying float vWetUp;varying vec2 vWetFoot;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      #ifdef USE_INSTANCING
      vec4 wetAt=modelMatrix*instanceMatrix*vec4(transformed,1.);vec3 wetN=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;
      #else
      vec4 wetAt=modelMatrix*vec4(transformed,1.);vec3 wetN=mat3(modelMatrix)*objectNormal;
      #endif
      vWetAt=wetAt.xyz;vWetUp=wetN.y/max(length(wetN),1e-4);
      vWetFoot=${foot?'vec2(grime.x,step(1e-6,abs(grime.x)+abs(grime.y)))':'vec2(0.)'};`)
    s.fragmentShader='uniform vec2 uWet;uniform vec3 uWetSky;uniform vec4 uWetDark;uniform vec4 uWetGloss;varying vec3 vWetAt;varying float vWetUp;varying vec2 vWetFoot;\n'+glsl+'\n'+s.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      float wetSheen=0.;
      if(uWet.x>.001){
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
        float wetAmount=wetMask*wetLocal(uWet.x,wetSpot(wetNoise(vWetAt.xz,length(fwidth(vWetAt.xz))),wetSun,wetGutter));
        float wetGloss=dot(wetGroup,uWetGloss)*wetShine*wetAmount;
        diffuseColor.rgb*=1.-dot(wetGroup,wetDarkK*uWetDark)*wetAmount;
        roughnessFactor=mix(roughnessFactor,min(roughnessFactor,dot(wetGroup,wetRoughK)),wetGloss*wetGlossFade(length(vViewPosition)));
        wetSheen=dot(wetGroup,wetSheenK)*wetGloss;
      }`)
      // The sky in the wet surface, the more the flatter one looks across it (the angle term of Schlick's Fresnel).
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(wetSheen>0.){float wetC=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),wetC2=wetC*wetC;
        totalEmissiveRadiance+=uWetSky*wetSheen*wetC2*wetC2*wetC;}`)
  }
  material.customProgramCacheKey=()=>'b1244'+kind+key
  return material
}
