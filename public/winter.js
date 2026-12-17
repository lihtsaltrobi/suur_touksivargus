// B891: the season on the ground and on the cars. Shader tweaks on the shared ground, road and
// roof materials (no new textures), and a brown haze over a dirty car's lower body.
import {T,vehicle,shells} from './art.js'
import {now} from './season.js'
import {level,levels} from './dirt-rules.js'

// 1 in winter: snow on grass and roofs, slush on the roads. Autumn turns the grass yellow-brown.
export const cover={snow:{value:now.season==='winter'?1:0},autumn:{value:now.season==='autumn'?1:0}}
const active=()=>now.season==='winter'||now.season==='autumn'
const noise=`float slushNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5);
  float c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
const vec3 snowWhite=vec3(.80,.84,.90);`
// Each kind keeps one function, so every tile's ground shares one compiled program.
const patches={
  // The aerial photo under a snow cover that keeps a hint of its detail; autumn browns the green.
  ground(s){
    head(s,'varying vec3 vSnowAt;','vSnowAt=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float green=diffuseColor.g-max(diffuseColor.r,diffuseColor.b);
      diffuseColor.rgb+=uAutumn*max(green,0.)*vec3(1.6,.25,-.2);
      float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
      diffuseColor.rgb=mix(diffuseColor.rgb,snowWhite*(.86+.3*lum+.06*slushNoise(vSnowAt.xz*.35)),uSnow*.86);`)
  },
  // Carriageways go grey-brown slush with darker wheel tracks and snow banks at the kerb,
  // markings fade under it, pavements stay lightly snowy. Pistes and rails keep their colour.
  road(s){
    head(s,'attribute float slush;attribute vec4 meet;attribute vec2 reach;varying float vSlush;varying vec4 vMeet;varying vec2 vReach;varying vec3 vSnowAt;','vSlush=slush;vMeet=meet;vReach=reach;vSnowAt=(modelMatrix*vec4(transformed,1.)).xyz;',
      `varying float vSlush;varying vec4 vMeet;varying vec2 vReach;varying vec3 vSnowAt;
      float inPatch(vec2 c,float r,float edge){return step(.1,r)*(1.-smoothstep(r,r*edge,distance(vSnowAt.xz,c)));}`)
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float n=slushNoise(vSnowAt.xz*.8);
      vec3 slushy=vec3(.135,.15,.19)+.05*n*n;
      // B957: in a junction patch (centre vMeet, radius vReach) the crossing strips lie in one plane;
      // both drop ruts, banks and markings for the same world-placed slush, so neither shows through.
      // White kerb banks fade over a wider ring: a shallow fork overlaps past the patch.
      float junction=max(inPatch(vMeet.xy,vReach.x,1.3),inPatch(vMeet.zw,vReach.y,1.3));
      if(vSlush<1.5){
        float a=abs(vSlush),wheel=1.-smoothstep(.05,.12,min(abs(a-.24),abs(a-.72)));
        float bank=max(inPatch(vMeet.xy,vReach.x,1.9),inPatch(vMeet.zw,vReach.y,1.9));
        // Slight changes of asphalt tone between passes of the paver.
        float seams=abs(fract(a*2.)-.5);
        float edge=smoothstep(.88,1.,a);
        float variation=.92+.12*n+.07*smoothstep(.17,.21,seams)-.34*edge;
        diffuseColor.rgb*=mix(variation,1.,junction);
        slushy=mix(slushy,vec3(.07,.075,.09),wheel*.85*(1.-junction));
        slushy=mix(slushy,snowWhite*.92,smoothstep(.84,1.,a)*.8*(1.-bank));
        diffuseColor.rgb=mix(diffuseColor.rgb,slushy,uSnow);
      }else if(vSlush<4.)diffuseColor.rgb=mix(diffuseColor.rgb,slushy,uSnow*mix(.55,1.,junction));
      else if(vSlush<6.){
        // Paving slabs stay aligned across curved streets and tile boundaries.
        vec2 st=vSnowAt.xz*1.14;
        vec2 cell=floor(st),p=fract(st);
        float tint=fract(52.982*fract(dot(cell,vec2(.06711,.00584))));
        vec2 aa=max(fwidth(st),vec2(.003));
        vec2 gap=1.-smoothstep(vec2(0.),aa+.009,min(p,1.-p));
        float nearView=1.-smoothstep(.06,.32,max(aa.x,aa.y));
        float grout=max(gap.x,gap.y)*nearView;
        diffuseColor.rgb*=.91+.14*tint+.06*n-.31*grout;
        diffuseColor.rgb=mix(diffuseColor.rgb,snowWhite,uSnow*(.39+.34*n));
      }`)
  },
  // Faces turned to the sky: flat and pitched roofs.
  roof(s){
    head(s,'varying float vUp;','vUp=normalize(mat3(modelMatrix)*objectNormal).y;','varying float vUp;')
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,snowWhite,uSnow*.9*smoothstep(.55,.8,vUp));`)
  },
  // B1012: the old town's steep tiles keep their red in winter; the snow lies on them in patches.
  tiles(s){
    head(s,'varying float vUp;varying vec3 vSnowAt;','vUp=normalize(mat3(modelMatrix)*objectNormal).y;vSnowAt=(modelMatrix*vec4(transformed,1.)).xyz;','varying float vUp;varying vec3 vSnowAt;')
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float drift=slushNoise(vSnowAt.xz*.21)*.65+slushNoise(vSnowAt.xz*1.1)*.35;
      diffuseColor.rgb=mix(diffuseColor.rgb,snowWhite,uSnow*.8*smoothstep(.56,.72,drift)*smoothstep(.45,.85,vUp));`)
  }
}
function head(s,vertexHead,vertexBody,fragmentHead=vertexHead.replace(/attribute[^;]*;/,'')){
  Object.assign(s.uniforms,{uSnow:cover.snow,uAutumn:cover.autumn})
  s.vertexShader=vertexHead+'\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n'+vertexBody)
  s.fragmentShader='uniform float uSnow;uniform float uAutumn;\n'+noise+fragmentHead+'\n'+s.fragmentShader
}
// Pavers and asphalt are visible year round. Other surfaces only need seasonal shaders.
export function snowy(material,kind){
  if(!active()&&kind!=='road')return material
  material.onBeforeCompile=patches[kind];material.customProgramCacheKey=()=>'b891'+kind
  return material
}

// Dirty cars: a shared haze box per level, sized to each car type once.
const drawMud=false
const mudGeo=new T.BoxGeometry(),sizes=new Map(),box3=new T.Box3()
const mudMats=Array.from({length:levels},(_,i)=>new T.MeshStandardMaterial({color:0x4a3a2a,roughness:1,transparent:true,opacity:i*.2,depthWrite:false}))
// o holds a car drawn by art.vehicle at its origin (an actor or a parked ride); dirt runs 0..1.
export function mud(o,type,dirt){
  // B952: the haze box read as a dark box round every car, so no dirt is drawn until a better look exists;
  // the dirt itself still rides in the snapshot and the car wash still cleans it.
  if(!drawMud){if(o.userData.mud)o.userData.mud.visible=false;return}
  const n=level(dirt||0)
  if(o.userData.mudLevel===n)return
  o.userData.mudLevel=n
  let m=o.userData.mud
  if(!n){if(m)m.visible=false;return}
  if(!m){
    if(!sizes.has(type)){
      // Measure a bare model of the type once, away from riders and labels.
      const bare=vehicle(new T.Group(),type);shells.delete(bare)
      box3.setFromObject(bare)
      sizes.set(type,box3.isEmpty()?null:[box3.getSize(new T.Vector3()),box3.getCenter(new T.Vector3())])
    }
    const s=sizes.get(type)
    if(!s)return
    const [size,centre]=s,low=centre.y-size.y/2
    m=o.userData.mud=new T.Mesh(mudGeo,mudMats[n]);m.name='mud'
    m.position.set(centre.x,low+size.y*.24,centre.z);m.scale.set(size.x*1.04,size.y*.46,size.z*1.03)
    o.add(m)
  }
  m.material=mudMats[n];m.visible=true
}
