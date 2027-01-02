// B891: the season on the ground and on the cars. Shader tweaks on the shared ground, road and
// roof materials (no new textures), and a brown haze over a dirty car's lower body.
import {T,vehicle,shells} from './art.js'
import {now} from './season.js'
import {level,levels} from './dirt-rules.js'
import {bias} from './road-layers.js'
import * as A from './asphalt-rules.js'
import {creaseOn} from './grime.js'
import {CREASE} from './contact-rules.js'
import {detail} from './ground-detail.js'
import {cobbleGLSL} from './cobble-rules.js'
import {reliefOn} from './relief.js'
import {DETAIL,AUTUMN,LITTER,PAVING,PAVEMENT,SPLIT,COBBLES,KERB_LOOK,SNOW,pulseGLSL,laidGLSL} from './ground-detail-rules.js'
import {LAWN} from './landcover-rules.js'
import {PAINT,groundLook} from './ground-paint-rules.js'
import {EDGE,TRACK,WASH,track,glslKinds,glsl as gravelGLSL} from './gravel-rules.js'
import {STONE,CODE} from './stone-ground-rules.js'
// A number as a GLSL float.
const F=v=>Number.isInteger(v)?v+'.':String(v)
// B1712: the lawn's linear colour over its lightness, the hue fresh grass takes.
const lawn=(c=>{const l=c.r*.3+c.g*.59+c.b*.11;return [c.r,c.g,c.b].map(v=>+(v/l).toFixed(3))})(new T.Color(LAWN))
// B1714: the mown verge's linear colour (ground-paint-rules.js PAINT.verge).
const verge=(c=>[c.r,c.g,c.b].map(v=>+v.toFixed(4)))(new T.Color(PAINT.verge.color))
// B1714: the painted ground (ground-paint-rules.js): the verge's hard edge from the road distance in the map's alpha, a
// pixel wide however near or far; all of it grass, so no paving to tread the snow on (that lies on the road's meshes).
// B1276: on a tile of an old town (uStone) the alpha's upper half is the stone's edge: gDeep metres into the stone, gStone
// its share of the pixel, gCode what its colour says of the nearest wall (stone-ground-rules.js).
const painted=`#ifdef USE_MAP
      gDeep=uStone>.5?(diffuseColor.a-.75)*${F(4*STONE.reach)}:-${F(STONE.reach)};float gRim=max(fwidth(gDeep)*.7,.02);
      gStone=smoothstep(-gRim,gRim,gDeep);gCode=diffuseColor.rgb;
      float gGap=uStone>.5?diffuseColor.a*${F(2*(STONE.verge+1))}-1.:diffuseColor.a*${F(PAINT.reach+PAINT.inside)}-${F(PAINT.inside)},gAa=max(fwidth(gGap)*.7,.02);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${verge.map(F).join(',')}),1.-smoothstep(${F(PAINT.verge.width)}-gAa,${F(PAINT.verge.width)}+gAa,gGap));
      diffuseColor.a=1.;
      #endif`

// Smooth noise from grain(), whose cells come round every 1024: slushNoise's go even some 100 km from the world's origin
// (Tartu), where its sines run out of digits.
const stoneNoise=`float stoneNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(grain(i+.5),grain(i+vec2(1.5,.5)),f.x),mix(grain(i+vec2(.5,1.5)),grain(i+1.5),f.x),f.y);}`
// B1276: the stone ground of an old town, over the grass where gStone says so: the streets' own cobbles on the world's
// axes; along a wall two courses of flags, laid by that wall (its distance and the way it runs from gCode, only where the
// whole texel is stone); a granite edging at a lawn. In winter trodden snow, thin enough that the stones show, whiter by
// the walls; no hard patches (they read as camouflage, B1668).
const {flags,edge,wall}=STONE,packed=SNOW.walk.packed
const stoned=`
      vec2 gTilt=vec2(0.),gFw=fwidth(vSnowAt.xz);float gPix=max(gFw.x,gFw.y);
      float gWall=gCode.r*${F(+((wall.to-wall.from)/CODE.wall).toFixed(3))}+${F(wall.from)},gTurn=gCode.g*${F(+(Math.PI/CODE.turn).toFixed(4))};
      vec2 gLaid=vec2(dot(vDetailAt,vec2(cos(gTurn),sin(gTurn)))/${F(flags.long)},gWall/${F(flags.deep)}),gLaidW=fwidth(gLaid);
      // Where two walls' flags would meet (the way runs from one's to the other's) lie cobbles.
      float gOne=1.-smoothstep(.15,.5,fwidth(gTurn)/max(gPix,1e-4));
      if(gStone>.001){
        vec2 xz=vSnowAt.xz;float n=slushNoise(xz*.8),gap;vec3 gEye=(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec3 stone=cobbles(xz/${F(PAVING.cobbles.size)},gPix/${F(PAVING.cobbles.size)},gEye.xz*(-uDeep*(1.-.7*uSnow)/max(gEye.y,.02)),gTilt,gap)*(.92+.16*n);
        float inner=smoothstep(${F(STONE.reach-.6)},${F(STONE.reach-.1)},gDeep),band=inner*gOne*smoothstep(-.4,-.2,gWall)*(1.-smoothstep(${F(flags.band)}-gPix*.5,${F(flags.band)}+gPix*.5,gWall));
        float row=floor(gLaid.y),run=gLaid.x+.5*row,near=1.-smoothstep(.2,.7,max(gLaidW.x,gLaidW.y));
        float seam=max(pulse(run,gLaidW.x,${F(+(flags.joint/flags.long).toFixed(4))}),pulse(gLaid.y,gLaidW.y,${F(+(flags.joint/flags.deep).toFixed(4))}));
        vec3 flag=vec3(${flags.color.map(F).join(',')})*(1.+near*(.3*grain(vec2(floor(run),row+7.)+.5)-.15))*(.93+.14*stoneNoise(xz*3.1))*(1.-.7*seam);
        stone=mix(stone,flag,band);gTilt*=1.-band;
        stone*=1.-.22*inner*(1.-smoothstep(0.,.35,gWall));
        float rim=1.-smoothstep(${F(edge.width)}-gPix*.5,${F(edge.width)}+gPix*.5,gDeep);
        stone=mix(stone,vec3(${edge.color.map(F).join(',')})*(.94+.12*n),rim);gTilt*=1.-rim;
        if(uSnow>.5){
          float lump=stoneNoise(xz*2.7)*.55+stoneNoise(xz*7.9+3.)*.45,lies=smoothstep(.15,.85,stoneNoise(xz*.21+5.)*.45+stoneNoise(xz*.83)*.3+lump*.25);
          lies=max(lies,inner*(1.-smoothstep(.1,.9,gWall+.5*(lump-.5))));
          vec3 worn=mix(stone,vec3(.135,.15,.19)+.05*n*n,.7);
          stone=mix(worn,vec3(${packed.map(F).join(',')})*(.86+.22*lump),.5+.42*lies);gTilt*=.6*(1.-.7*lies);
        }
        diffuseColor.rgb=mix(diffuseColor.rgb,stone,gStone);
      }`

// 1 in winter: snow on grass and roofs, slush on the roads. Autumn turns the grass yellow-brown.
export const cover={snow:{value:now.season==='winter'?1:0},autumn:{value:now.season==='autumn'?1:0}}
const active=()=>now.season==='winter'||now.season==='autumn'
// B1837: the noise's four corners in one vector: the road's program calls it some 70 times, each written out in full by
// the driver's compiler.
const noise=`float slushNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);const vec2 k=vec2(127.1,311.7);
  vec4 h=fract(sin(vec4(dot(i,k),dot(i+vec2(1,0),k),dot(i+vec2(0,1),k),dot(i+vec2(1,1),k)))*43758.5);
  h.xy=mix(h.xy,h.zw,f.y);return mix(h.x,h.y,f.x);}
const vec3 snowWhite=vec3(.80,.84,.90);`
const grainGLSL='float grain(vec2 p){return fract(sin(dot(mod(floor(p),1024.),vec2(127.1,311.7)))*43758.5);}'
// Each kind keeps one function, so every tile's ground shares one compiled program.
const patches={
  // The ground (painted from the land cover, B1714, or the aerial photo) under a snow cover that keeps a hint of its
  // detail; autumn browns the green.
  ground(s){
    // B1644: the detail map's place, from the tile's own corner (DETAIL.period divides a tile), so it stays precise
    // far from the world's origin. B1775: laid in patches, each turned its own way (ground-detail-rules.js laidGLSL).
    head(s,'varying vec3 vSnowAt;varying vec2 vDetailAt;',`vSnowAt=(modelMatrix*vec4(transformed,1.)).xyz;vDetailAt=transformed.xz+mod(modelMatrix[3].xz,${F(DETAIL.period)});`,
      'varying vec3 vSnowAt;varying vec2 vDetailAt;uniform sampler2D uDetail;uniform float uStone,uDeep;'+laidGLSL+grainGLSL+cobbleGLSL+pulseGLSL+stoneNoise)
    s.uniforms.uDetail=detail;s.uniforms.uDeep=reliefOn // B1231: how deep the cobbles' joints look, by the graphics tier
    // B1276: 1 on a tile whose map has stone in it (city.js paintCover), a value of each material's own.
    s.uniforms.uStone={value:this?.userData?.stone?1:0,still:true}
    const photo=groundLook.photo
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float gStone=0.,gDeep=-${F(STONE.reach)};vec3 gCode=vec3(0.);
      ${photo?'':painted}
      // B1644: grey (low saturation) in the photo: paving, a path or a yard, where people tread the snow down.
      float gSat=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
      // B1573: the photo's olive grass turns a fresh green in two tones, light and dark patches a few metres across;
      // sand (too much blue), bare soil and roofs (too much red) and grey paving keep their colour.
      float veg=${photo?'smoothstep(0.,.03,diffuseColor.g-max(diffuseColor.r*.82,diffuseColor.b*2.2))':`smoothstep(.86,.95,diffuseColor.g/max(diffuseColor.r,.001))*(1.-smoothstep(.6,.85,diffuseColor.b/max(diffuseColor.g,.001)))`};
      // wood: the deeper green of a forest's floor (landcover-rules.js WOODLAND), where needles and old leaves lie between the moss.
      float wood=${photo?'0.':'smoothstep(1.8,2.,diffuseColor.g/max(diffuseColor.r,.001))*(1.-smoothstep(.6,.85,diffuseColor.b/max(diffuseColor.g,.001)))'};
      // B2455: on the painted ground blades stand where it is green or the yellow of a field, stones lie on sand, soil and yards.
      float slow=slushNoise(vSnowAt.xz*.15),tuft=slow*.65+slushNoise(vSnowAt.xz*.7)*.35;
      // B1712: in the lawn's hue (landcover-rules.js LAWN, its linear colour over its lightness). B1714: the painted
      // ground keeps its cover's colour and only its tufts, a few percent lighter and darker.
      ${photo?`vec3 fresh=vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11)))*vec3(${lawn.map(F).join(',')})*(.84+.36*tuft);
      diffuseColor.rgb=mix(diffuseColor.rgb,fresh,veg*.6*(1.-uAutumn));`:'diffuseColor.rgb*=.94+.12*tuft;'}
      float green=diffuseColor.g-max(diffuseColor.r,diffuseColor.b);
      diffuseColor.rgb+=uAutumn*max(green,0.)*vec3(${AUTUMN.map(F).join(',')});
      // B1644: what the 60 cm texels of the photo cannot show (ground-detail-rules.js): blades and clumps on the grass,
      // grit on bare ground and paving; under snow its ripples and lumps, and the paving's snow trodden greyer.
      // B1775: two readings, each fading out where its patch ends and the next, turned and shifted, begins.
      vec3 gPatch=patches(vSnowAt.xz,slow);float gSize=mix(1.,${F(DETAIL.snowSize)},uSnow);
      vec2 gX=dFdx(vDetailAt),gY=dFdy(vDetailAt);
      vec4 gd=laid(vDetailAt,gPatch.x,${F(DETAIL.near)}*gSize,gX,gY)*gPatch.z+laid(vDetailAt,gPatch.y,${F(DETAIL.far)}*gSize,gX,gY)*(1.-gPatch.z);
      // From a roof or a plane the clumps go to their mean before any of them could be counted.
      gd*=evened(gPatch.z)*(1.-smoothstep(${DETAIL.calm.map(F).join(',')},min(length(dFdx(vSnowAt.xz)),length(dFdy(vSnowAt.xz)))));
      float litter=wood*(1.-uSnow)*smoothstep(.5,.62,slushNoise(vSnowAt.xz*.9+7.)*.55+tuft*.45+.4*gd.r),trod=(1.-veg)*(1.-smoothstep(.05,.14,gSat));
      diffuseColor.rgb*=1.+2.*(1.-uSnow)*mix(vec3(${F(DETAIL.grit)}*gd.g),${F(DETAIL.grass)}*gd.r*vec3(1.12,1.,.7)*(1.-.35*wood),veg);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${LITTER.map(F).join(',')})*(1.+2.4*gd.r)*(.85+.3*slow),litter*.72); // the blades' strokes are its needles
      float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
      vec3 snowLies=snowWhite*(.86+.3*lum+.06*slushNoise(vSnowAt.xz*.35))*(1.+${F(4*DETAIL.snow)}*(gd.b+gd.a)); // (its slopes: the side towards the light is the paler)
      snowLies*=1.-${F(DETAIL.trodden)}*trod*(.7+.6*slushNoise(vSnowAt.xz*.6+3.));
      diffuseColor.rgb=mix(diffuseColor.rgb,snowLies,uSnow*.86);${photo?'vec2 gTilt=vec2(0.);':stoned}`)
    // B1644: the slopes of the snow's ripples and lumps turn the light, so the snow has relief.
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec2 gSlope=mix(gd.ba*${F(DETAIL.bump)}*uSnow,gTilt,gStone);
      normal=normalize(normal-(viewMatrix*vec4(gSlope.x,0.,gSlope.y,0.)).xyz);`)
  },
  // Carriageways go grey-brown slush with darker wheel tracks and snow banks at the kerb,
  // markings fade under it, pavements stay lightly snowy. Pistes and rails keep their colour.
  road(s){
    // B1610: each layer pulled its rank's depth steps towards the camera (road-layers.js), so none fights another.
    head(s,'attribute float slush;attribute vec4 meet;attribute vec2 reach;attribute float paving;attribute float along;attribute float rank;varying float vSlush;varying vec4 vMeet;varying vec2 vReach;varying vec3 vSnowAt;varying float vPaving;varying float vAlong;varying vec3 vBankN;','vSlush=slush;vBankN=normalMatrix*objectNormal;vMeet=meet;vReach=reach;vPaving=paving;vAlong=along;vSnowAt=(modelMatrix*vec4(transformed,1.)).xyz;gl_Position.z-=rank*'+bias.toExponential(6)+'*gl_Position.w;',
      `varying float vSlush;varying vec4 vMeet;varying vec2 vReach;varying vec3 vSnowAt;varying float vPaving;varying float vAlong;varying vec3 vBankN;
      float inPatch(vec2 c,float r,float edge){return step(.1,r)*(1.-smoothstep(r,r*edge,distance(vSnowAt.xz,c)));}
      float hash(vec2 c){return fract(52.982*fract(dot(c,vec2(.06711,.00584))));}
      // Joints of a grid of cells (a the cells a pixel spans), faded out where a cell gets smaller than a few pixels.
      float joints(vec2 st,vec2 a,float w){vec2 p=fract(st);a=max(a,vec2(.001));vec2 g=1.-smoothstep(vec2(0.),a+w,min(p,1.-p));
        return max(g.x,g.y)*(1.-smoothstep(.08,.3,max(a.x,a.y)));}
      // B1446: how fast the slush value grows over the ground, from screen derivatives of both: across a carriageway
      // or a kerb; zero on a strip of one value (a footway, a junction fill). Only good for its size and for
      // short reaches: far from the world's origin the derivatives of the position are a few percent off.
      vec2 acrossOf(vec2 px,vec2 py,float sx,float sy){float det=px.x*py.y-px.y*py.x;
        return abs(det)<1e-12?vec2(0.):vec2(py.y*sx-px.y*sy,px.x*sy-py.x*sx)/det;}
      // A random value per cell of a fine grid; kept to small numbers so sin stays random on every GPU.
      ${grainGLSL}
      // grain() of four cells of a column at once.
      vec4 grains(float x,vec4 y){x=mod(floor(x),1024.);y=mod(floor(y),1024.);const vec2 k=vec2(127.1,311.7);
        return fract(sin(vec4(dot(vec2(x,y.x),k),dot(vec2(x,y.y),k),dot(vec2(x,y.z),k),dot(vec2(x,y.w),k)))*43758.5);}
      // B1668: round grains of sand and grit, one at most a cell (p in cells) and that with the chance given.
      float specks(vec2 p,float chance){vec2 c=floor(p),o=vec2(grain(c+.5),grain(c+vec2(41.5,17.5)))*.5+.25;
        float r=.18+.2*grain(c+vec2(9.5,3.5));return step(grain(c+vec2(23.5,61.5)),chance)*(1.-smoothstep(r*.55,r,length(fract(p)-o)));}
      // 1 inside a box of half size h round p, soft over a pixel aa.
      float box(vec2 p,vec2 h,float aa){vec2 d=abs(p)-h;return 1.-smoothstep(-aa,aa,max(d.x,d.y));}
      // A dark joint line at distance d (in the units of aa) from a stone's edge, gone where stones get too small.
      float joint(float d,float aa,float w,float size){return (1.-smoothstep(0.,aa+w,d))*(1.-smoothstep(.08*size,.3*size,aa));}
      // B1241: a crack of half width w at distance d (metres), its share of a pixel aa wide far off, so it fades, not flickers.
      float crackLine(float d,float w,float aa){return (1.-smoothstep(w,w+aa,d))*min(1.,2.*w/aa);}
      // 20 x 10 cm pavers in herringbone, p in tenths of a metre: (seed of the paver, distance to its nearest edge
      // across x, across y). H pavers lie at [r+4n,r+4n+2] x [r,r+1], the rest stand upright at [c,c+1] x [c+1+4n,c+3+4n].
      vec3 herring(vec2 p){float r=floor(p.y),e=mod(p.x-r,4.);
        if(e<2.)return vec3(hash(vec2(r,floor((p.x-r)/4.))+.31),min(e,2.-e),min(fract(p.y),1.-fract(p.y)));
        float c=floor(p.x),f=mod(p.y-c-1.,4.);
        return vec3(hash(vec2(c+.5,floor((p.y-c-1.)/4.)*1.7)),min(fract(p.x),1.-fract(p.x)),min(f,2.-f));}
      // B1645: the share of a pixel on joints of half width w (cells) along one axis (ground-detail-rules.js pulse).
      ${pulseGLSL}
      // A stone's rounded edges, e cells wide, as a tilt towards its joints (-1..1 each axis), gone once under a pixel.
      vec2 bevel(vec2 p,vec2 e,vec2 a){vec2 q=p-.5;return sign(q)*smoothstep(.5-e,vec2(.5),abs(q))*(1.-smoothstep(e,3.*e,a));}
      uniform float uDeep;
      ${cobbleGLSL}
      // slushNoise and how fast it changes along x and y: the width of a pixel in a noise without a screen gradient.
      vec3 slushSlope(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);const vec2 k=vec2(127.1,311.7);
        vec4 h=fract(sin(vec4(dot(i,k),dot(i+vec2(1,0),k),dot(i+vec2(0,1),k),dot(i+vec2(1,1),k)))*43758.5);
        vec2 e=mix(h.xy,h.zw,u.y),g=mix(h.xz,h.yw,u.x);return vec3(mix(e.x,e.y,u.x),d.x*(e.y-e.x),d.y*(g.y-g.x));}
      // B1646: a pavement's asphalt: its tone at st (metres along the kerb, from the carriageway), by its wear: grey
      // with pale and dark stones close up (chips), cracks, lots dug up and relaid darker with sealed edges (lots: 1 in
      // the street's frame, 0 on a footway).
      float walkTone(vec2 xz,vec2 st,float wear,float pix,float lots,vec2 chips,float crack){
        float tone=.95+.12*(slushNoise(xz*.3)-.5)+.07*(slushNoise(xz*2.3)-.5)+${F(PAVING.asphalt.grain)}*(chips.x-.7*chips.y);
        vec2 size=vec2(3.1,1.7),lot=floor(st/size),lp=(fract(st/size)-.5)*size,hs=vec2(1.1+.35*hash(lot+2.1),.55+.25*hash(lot+3.3));
        float dug=lots*step(hash(lot+.71),mix(${F(PAVING.asphalt.patch[0])},${F(PAVING.asphalt.patch[1])},wear)),patched=box(lp,hs,pix)*dug,seal=box(lp,hs+.03,pix)*dug-patched;
        return tone*(1.-${F(PAVING.asphalt.crack)}*(.4+.6*wear)*crack)*(1.-.16*patched)*(1.-.3*seal);}`)
    s.uniforms.uCrease=creaseOn // B1284
    s.uniforms.uDetail=detail // B1644
    s.uniforms.uDeep=reliefOn // B1231
    s.fragmentShader='uniform float uCrease;uniform sampler2D uDetail;'+laidGLSL+gravelGLSL+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      // B1645: the world's slope (x, z) the stones' edges, a heaved slab and the kerb's arris tilt the light by.
      vec2 roadBump=vec2(0.);
      float gPool=0.; // B2265: standing water on a loose road (wet.js)
      float snowWet=0.; // B1668: how wet the winter surface is here (wheel tracks, trodden lanes)
      float n=slushNoise(vSnowAt.xz*.8);
      vec3 slushy=vec3(.135,.15,.19)+.05*n*n;
      // B1446: the strip's frame: rate (slush per metre across), metres along it (from the strip's corners, streets.js)
      // and the ground's metres a pixel.
      // B1249: every screen gradient is taken here and none inside a branch: there it makes the compiler work out both
      // sides of the branch, and the driver needed seconds longer for the program (tests/shader-cost.test.mjs).
      // B1750: how far the ground moves in a pixel, from the place seen from the camera: far from the world's origin (Tartu
      // is 160 km off) a float has only centimetres left of the world's place, and what is measured with it crawled.
      vec3 snowX=-(vec4(dFdx(vViewPosition),0.)*viewMatrix).xyz,snowY=-(vec4(dFdy(vViewPosition),0.)*viewMatrix).xyz;vec4 strip=vec4(dFdx(vSlush),dFdy(vSlush),dFdx(vAlong),dFdy(vAlong));
      vec2 xz=vSnowAt.xz,fw=abs(snowX.xz)+abs(snowY.xz),grad=acrossOf(snowX.xz,snowY.xz,strip.x,strip.y),runG=acrossOf(snowX.xz,snowY.xz,strip.z,strip.w);
      float rate=length(grad),runRate=length(runG),pix=max(fw.x,fw.y),run=vAlong,near=1.-smoothstep(.01,.03,pix);
      // B957: in a junction patch (centre vMeet, radius vReach) the crossing strips lie in one plane;
      // both drop ruts, banks and markings for the same world-placed slush, so neither shows through.
      // White kerb banks fade over a wider ring: a shallow fork overlaps past the patch.
      float junction=max(inPatch(vMeet.xy,vReach.x,1.3),inPatch(vMeet.zw,vReach.y,1.3));
      // B1249: what several parts of a street share is worked out in one place, before the parts: the compiler copies a
      // function's whole body to each call. The old town's cobbles (B1646), on the world's axes or a pavement's in its
      // street's frame, metres along its kerb and from it (framed); and the asphalt of carriageways and pavements: its
      // chips (pale and dark stones of about a centimetre, faded out before they would sparkle) and sealed cracks.
      float code=-vPaving-1.,known=step(-.5,code),bits=floor(max(code,0.)),worn01=fract(max(code,0.)),walkKind=mod(bits,4.)*known,walkOut=(vSlush-5.3)*10.;
      bool street=vPaving<=.5&&vSlush<1.5,onWalk=vPaving<=.5&&vSlush>=4.6&&vSlush<6.,framed=onWalk&&vSlush>5.25&&rate>1e-3&&runRate>.3;
      vec2 walkAt=framed?vec2(run,walkOut):xz,walkPix=framed?vec2(abs(strip.z)+abs(strip.w),(abs(strip.x)+abs(strip.y))*10.):fw,stoneTilt=vec2(0.),chips=vec2(0.);
      vec3 stones=vec3(0.);float crack=0.,tarTone=1.;
      if(vPaving>=${F(COBBLES-.5)}||onWalk&&abs(walkKind-${F(PAVEMENT.cobbles)})<.5){
        // B1231: the ground the look covers for each metre down, on the world's axes or a pavement's.
        vec3 eye=(vec4(vViewPosition,0.)*viewMatrix).xyz;vec2 way=eye.xz*(-uDeep*(1.-.7*uSnow)/max(eye.y,.02));
        if(framed)way=vec2(dot(way,runG),dot(way,grad)*10.);
        float gap;stones=cobbles(walkAt/${F(PAVING.cobbles.size)},max(walkPix.x,walkPix.y)/${F(PAVING.cobbles.size)},way,stoneTilt,gap)*(.92+.16*n);
      }else if(street||onWalk&&(framed||abs(walkKind-${F(PAVEMENT.pavers)})>=.5)){
        float wear=mix(street?${A.BASE.street}:${F(PAVING.base)},worn01,known),wide=street?.31:.45,fine=street?4.3:5.1;
        chips=vec2(step(.86,grain(xz*95.)),step(grain(mat2(.8,.6,-.6,.8)*xz*120.),.18))*(1.-smoothstep(.0035,.01,pix));
        // The sealed crack network of B1446, more of it the older the asphalt.
        vec3 c1=slushSlope(xz*wide+(street?vec2(3.1,7.7):vec2(7.1,3.3))),c2=slushSlope(xz*fine);
        vec2 cg=c1.yz*wide+.035*fine*c2.yz;float cn=c1.x+.035*c2.x,cw=max(abs(dot(cg,snowX.xz))+abs(dot(cg,snowY.xz)),1e-5);
        vec2 old=street?vec2(${A.NETWORK.at},${A.NETWORK.wear}):vec2(.62,.3);
        crack=(1.-smoothstep(.006,.006+cw,abs(cn-.5)))*min(1.,.012/cw)*smoothstep(old.x-old.y*wear,old.x+(street?.1:.13)-old.y*wear,slushNoise(xz*(street?.09:.11)+(street?11.:3.)));
        if(onWalk)tarTone=walkTone(xz,walkAt,wear,pix,framed?1.:0.,chips,crack);
      }
      // B1278, B1750: the manhole covers and drain grates of every hard carriageway (asphalt-rules.js LID, HUB, GRATE), found
      // here and laid over whatever the road is made of, below. iron: the colour and how much of it; bed: how much of the
      // square of newer asphalt, of its sealed edge, of the pale collar and of the grate's stain.
      vec4 iron=vec4(0.),bed=vec4(0.);
      if(vSlush<1.5&&(vPaving<3.5||vPaving>=${F(COBBLES-.5)})){
        float hw=1./max(rate,1e-4),strips=step(1e-4,rate),wear=mix(${A.BASE.street},worn01,known),side=sign(vSlush);
        float r1=vReach.x>.1?vReach.x*1.3:-99.,r2=vReach.y>.1?vReach.y*1.3:-99.,j1=distance(xz,vMeet.xy)-r1,j2=distance(xz,vMeet.zw)-r2;
        // At most one cover in each 10 m square of the world, near the middle of a lane, not on a crossing or its stop line.
        vec2 lot=floor(xz/${A.LID.lot}.),centre=(lot+.2+.6*vec2(hash(lot+.5),hash(lot.yx+3.7)))*${A.LID.lot}.;
        float lanes=max(1.,floor(hw/${A.LID.lane}+.5)),ac=abs(vSlush+dot(grad,centre-xz)),gap=min(distance(centre,vMeet.xy)-r1,distance(centre,vMeet.zw)-r2);
        float fits=step(abs(fract(ac*lanes)-.5),${A.LID.band})*step(ac,.93)*step(${F(A.LID.clear)},gap)*step(hash(lot+9.1),${A.LID.chance}+${A.LID.wear}*wear+${A.LID.by}*step(gap,${F(A.LID.near)}))*step(junction,.001)*strips;
        // Or the one in the middle of a junction, the same for every strip that crosses there.
        vec3 hub=j2<j1?vec3(vMeet.zw,vReach.y):vec3(vMeet.xy,vReach.x);vec2 hc=floor(hub.xy),mid=hub.xy+(vec2(hash(hc+.7),hash(hc.yx+5.1))*2.-1.)*${A.HUB.off}*hub.z;
        float atHub=step(distance(xz,mid),1.2)*step(${F(A.HUB.least)},hub.z);
        centre=mix(centre,mid,atHub);fits=mix(fits,step(hash(hc+2.3),${A.HUB.chance}),atHub)*(1.-known*step(15.5,bits));
        // Soft over the pixel's own reach outward from its middle, so it stays sharp across the view and only blurs along
        // it; gone before it is smaller than a pixel or two and could flicker.
        vec2 dl=xz-centre;float lr=length(dl),out1=1./max(lr,.02);
        float lp=.6*(abs(dot(dl,snowX.xz))+abs(dot(dl,snowY.xz)))*out1+.001,shown=fits*(1.-smoothstep(.3,.9,pix));
        float cover=1.-smoothstep(${A.LID.r}-lp,${A.LID.r}+lp,lr),plate=1.-smoothstep(${A.LID.iron}-lp,${A.LID.iron}+lp,lr);
        // Set in a square of newer asphalt with a sealed edge, in the street's own frame, or in a pale collar of mortar.
        vec2 sq=rate>1e-4?abs(vec2(dot(dl,grad),dot(dl,vec2(-grad.y,grad.x))))*hw:abs(dl);
        float squared=step(hash(lot+4.3),.2+.5*smoothstep(.3,.7,wear))*(1.-atHub),sd=max(sq.x,sq.y)-${A.LID.patch}-.12*hash(lot+7.7),sp=max(lp,.5*pix);
        float inSq=1.-smoothstep(-sp,sp,sd);
        bed.xyz=vec3(inSq*squared,(1.-smoothstep(-sp,sp,sd-.045)-inSq)*squared,(1.-smoothstep(${A.LID.ring}-lp-.02,${A.LID.ring}+lp+.02,lr))*(1.-squared))*shown;
        // The plate: a waffle of raised squares and a groove round its middle, worn bright by the tyres; a black gap; the
        // frame, brighter still.
        vec2 stud=abs(fract(sq*11.)-.5);float fineP=1.-smoothstep(.025,.07,pix),wideP=1.-smoothstep(.06,.16,pix);
        float raised=mix(.6,1.-smoothstep(.36,.43,max(stud.x,stud.y)),fineP),groove=(1.-smoothstep(.0,.022+lp,abs(lr-.19)))*wideP;
        float gapIn=(1.-smoothstep(.012,.02+lp,abs(lr-${A.LID.iron})))*wideP;
        vec3 metal=mix(vec3(.012,.0115,.011)+vec3(.036,.034,.031)*raised*(1.-groove),vec3(.1,.096,.088),1.-plate)*(1.-.85*gapIn);
        iron=vec4(metal,cover*shown);
        // It has sunk a little, and the asphalt dips towards it.
        roadBump+=dl*out1*.16*shown*(1.-cover)*(1.-smoothstep(${A.LID.r},.85,lr))*(1.-smoothstep(.03,.12,pix));
        // Drain grates in the gutter: every 27 m along each kerb (6.5 and -7 m into each piece of its line) and one just past
        // each junction's patch, before its crossing; the periodic ones keep clear of the junction.
        float kb=mod(bits,4.),metres=(1.-abs(vSlush))*hw,kerbed=known*(side<0.?mod(kb,2.):step(1.5,kb));
        vec2 gHalf=vec2(${A.GRATE.half[0]},${A.GRATE.half[1]}),gPix=vec2(abs(strip.z)+abs(strip.w),(abs(strip.x)+abs(strip.y))*hw)*.6+.001;
        vec2 gp=vec2(mod(run-(side>0.?${F(A.GRATE.first[1])}:${F(A.GRATE.first[0])}),${A.GRATE.every}.)-${A.GRATE.every/2},metres-${A.GRATE.at});
        float corner=min(abs(j1-${A.GRATE.corner}),abs(j2-${A.GRATE.corner}));bool atCorner=corner<1.2;
        if(atCorner)gp.x=corner;
        kerbed*=(atCorner?1.:step(${F(A.GRATE.clear)},min(j1,j2)))*strips*(1.-junction)*(1.-smoothstep(.3,.9,pix));
        vec2 gd=abs(gp)-gHalf,gIn=1.-smoothstep(-gPix,gPix,gd),gSlot=1.-smoothstep(-gPix,gPix,gd+.035);
        float grate=gIn.x*gIn.y*kerbed,bars=mix(.15,smoothstep(.26,.34,abs(fract(gp.x*15.)-.5)),1.-smoothstep(.012,.035,gPix.x));
        bed.w=kerbed*(1.-smoothstep(0.,${A.GRATE.stain},length(max(gd,0.)*vec2(.45,1.))));
        iron=mix(iron,vec4(mix(vec3(.25,.24,.22),mix(vec3(.001),vec3(.042,.04,.037),bars),gSlot.x*gSlot.y),1.),grate);
      }
      if(vPaving>.5){
        // B1411: what the road is made of (road-surface.js classes): 1 concrete, 2 pavers, 3 sett, 4 compacted,
        // 5 gravel, 6 dirt, 7 grass. The base colour comes with the vertex; here only its pattern, world-placed.
        vec2 q=vSnowAt.xz;float k=floor(vPaving+.5),fine=slushNoise(q*7.3),grain=slushNoise(q*29.),tone=1.;
        float a=vSlush<1.5?abs(vSlush):.5,rut=vSlush<1.5?1.-smoothstep(.07,.2,abs(a-.45)):0.;
        if(k>${F(COBBLES-.5)}){
          // B1646: an old town's cobbles (ground-detail-rules.js cobbled), on the world's axes.
          diffuseColor.rgb=stones;
          roadBump+=stoneTilt*(1.-.6*uSnow)*(1.-max(iron.a,.8*bed.z)); // the slush fills the joints
        }else if(k<1.5){vec2 st=q/vec2(4.,3.5);tone=.93+.07*n+.04*fine+.06*hash(floor(st))-.3*joints(st,fw/vec2(4.,3.5),.004);}
        else if(k<2.5){
          // Running bond of 20 x 10 cm pavers.
          vec2 st=q*vec2(5.,10.);st.x+=.5*mod(floor(st.y),2.);
          tone=.9+.16*hash(floor(st))+.05*n-.32*joints(st,fw*vec2(5.,10.),.05);
        }else if(k<3.5){
          // Sett: rows of rounded granite blocks about 14 cm across, each its own shade, in dark joints.
          vec2 st=q*vec2(7.,8.5);st.x+=.5*mod(floor(st.y),2.)+.3*hash(vec2(floor(st.y),3.));
          vec2 c=floor(st),p=fract(st)-.5,a2=fw*vec2(7.,8.5);float h=hash(c),sharp=1.-smoothstep(.12,.45,max(a2.x,a2.y));
          float stone=1.-smoothstep(.34,.5,max(abs(p.x),abs(p.y))*.55+length(p)*.5);
          float face=(.78+.42*h)*(1.06-.35*dot(p,p))+.08*(grain-.5);
          tone=mix(.92+.06*n,mix(.42,face,stone),sharp);
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.98,.93),h*sharp);
        }else{
          // B2265: loose ground (gravel-rules.js has where what lies): wheel tracks pressed hard and pale, loose stones beside them,
          // grass on the crown of a narrow one and in from its wandering edges, washboard and potholes. In the rain the holes and
          // the tracks hold water. Where there is no lane to measure in (a junction, a yard) only the ground itself.
          // Whole-number dice for its noise as well: the other's (slushNoise) run out of digits 20 km from the middle of the world.
          float blot=gField(q,1.43,10.),grit=gField(q,.077,12.),lump=gField(q,.19,13.),speck=step(.74,grit)-.8*step(grit,.2),soak=uWet.x*(1.-uSnow);
          vec2 g2=fw*13.;
          bool way=vSlush<1.5;
          float gW=1./max(rate,1e-4),gM=vSlush*gW,own=way&&rate>1e-4?1.-junction:0.;
          vec4 kind=vec4(step(k,4.5),step(4.5,k)*step(k,5.5),step(5.5,k)*step(k,6.5),step(6.5,k));
          // By a junction the corners are filled with ground of their own: no edge and no grass between them and the road.
          float open=max(inPatch(vMeet.xy,vReach.x,3.),inPatch(vMeet.zw,vReach.y,3.)),shut=own*(1.-open);
          float edge=gW-abs(gM),wander=shut*${F(EDGE.in)}*(.45*gField(q,${F(EDGE.size)},8.)+.3*lump+.25*grit);
          if(shut>0.&&edge<wander)discard; // the ground it is laid on shows
          float narrow=1.-smoothstep(2.2,2.7,gW),tr=way?mix(.4,${track},own):.6;
          float crown=own*narrow*(1.-smoothstep(.25,.5,abs(gM))),side=shut*(1.-smoothstep(.15,.75,edge-wander));
          // How much grass: hardly any on a kept road, most on a grassy track; in tufts.
          float green=max(dot(kind,vec4(.35,.5,.75,1.))*crown,side*.62),tuft=smoothstep(.98-green,1.12-green,.4*blot+.3*grit+.3*lump);
          vec4 hole=own>0.?gHole(q,dot(kind,vec4(${glslKinds('hole')}))):vec4(0.);
          float wash=own*dot(kind,vec4(${glslKinds('wash')}))*smoothstep(${F(WASH.from)},${F(WASH.to)},gField(q,${F(WASH.size)},2.))*(.35+.65*tr)*(1.-smoothstep(.12,.4,pix))*step(.3,runRate);
          float turn=run*${F(2*Math.PI/WASH.wave)}+1.3*blot;
          tone=.86+.2*blot+.08*lump+(k<5.5?.24:.1)*speck*(1.-.75*tr)*(1.-smoothstep(.1,.4,max(g2.x,g2.y)));
          // B1644: stones and grit from the ground's detail map (ground-detail-rules.js), mipmapped and anisotropic, so
          // the path keeps its grain at walking distance and calms far off instead of going flat at once.
          vec3 kPatch=patches(q,slushNoise(q*.15)); // B1775: in turned patches, like the grass
          // B2455: stones in the channel of the gravel, blades in that of the lawn, for the grass along its middle and sides.
          vec2 kGrain=(laid(q,kPatch.x,${F(DETAIL.stones[0])},snowX.xz,snowY.xz).rg*kPatch.z+laid(q,kPatch.y,${F(DETAIL.stones[1])},snowX.xz,snowY.xz).rg*(1.-kPatch.z))*evened(kPatch.z);
          tone*=1.+${F(DETAIL.gravel)}*(1.25-.55*tr)*kGrain.y;
          // Dry, the tracks are ground to pale dust and the loose stones between are darker; wet, the tracks are the mud.
          tone*=mix(1.,mix(.86,1.1,tr),own)*(1.-.1*side)*(1.+.09*wash*sin(turn))*(1.-.45*hole.x+.5*hole.x*(1.-hole.x));
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.62,.5),soak*tr*dot(kind,vec4(.35,.4,1.,.8)));
          // The loose stones: paler and greyer than the fines pressed into the tracks, heaped along the tracks' sides.
          float heap=own*(1.-tr)*dot(kind,vec4(.6,1.,.12,0.))*smoothstep(.25,.65,.45*lump+.35*grit+.2*blot);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.31,.27)*(.62+.6*grit)*(1.+2.2*kGrain.y)*(1.-.45*soak),heap*.75);
          // B2455: and single pale ones on top of it all, strewn wider than the heaps: the map's palest stones.
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.48,.43)*(1.-.4*soak),own*(1.-.7*tr)*dot(kind,vec4(.7,.8,.15,0.))*smoothstep(.2,.3,kGrain.y)*.8);
          if(k>6.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.18,.115),tr*own*.8);
          diffuseColor.rgb=mix(diffuseColor.rgb,(vec3(${verge.map(F).join(',')})+uAutumn*vec3(${AUTUMN.map(v=>F(v*(verge[1]-Math.max(verge[0],verge[2])))).join(',')}))*(.72+.1*grit+.2*lump)*(1.+${F(2*DETAIL.grass)}*kGrain.x),tuft*(1.-hole.x)*.92);
          roadBump+=hole.zw/max(length(hole.zw),.02)*hole.x*(1.-hole.x)*4.*.45*(1.-smoothstep(.05,.2,pix));
          roadBump+=runG/max(runRate,1e-3)*wash*${F(+(WASH.high*Math.PI/WASH.wave).toFixed(4))}*cos(turn);
          roadBump+=(1.-tr)*(1.-smoothstep(.01,.05,pix))*.22*vec2(grit-.5,lump-.5);
          // Standing water with a damp rim; its shore follows the lumps of the ground.
          float low=max(hole.x,tr*own*smoothstep(.5,.95,.8*blot+.3*gField(q,.6,14.))*dot(kind,vec4(.6,.75,1.,.85)))+.22*(lump-.5)+.1*(grit-.5),shore=1.02-.72*soak;
          gPool=smoothstep(shore,shore+.07,low)*step(.05,soak);tone*=1.-.3*smoothstep(shore-.3,shore,low)*soak;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.11,.085),gPool*.85);tone=mix(tone,1.,gPool);roadBump*=1.-gPool;
          rut=tr*own*(.5+.8*lump);
        }
        diffuseColor.rgb*=tone;
        // Winter: the paved ones go to slush, loose ground stays under packed snow with darker ruts.
        float hard=step(k,3.5)+step(${F(COBBLES-.5)},k);
        diffuseColor.rgb=mix(diffuseColor.rgb,hard>.5?slushy:snowWhite*(.84+.12*n-.1*rut),uSnow*(hard>.5?.8:.93-.4*rut));
      }else if(vSlush<1.5){
        float a=abs(vSlush);
        // B1241, B1278: the street's code (asphalt-rules.js): which kerbs it has (bit 1 the right, 2 the left) and how
        // worn it is; a carriageway without one wears like a street. What follows the strip's own frame (own) fades in
        // junctions, where two strips share one plane; what lies on the world's axes fades there too (calm).
        // B981: and which of its edges meet a fork partner's asphalt (4 the right, 8 the left): no bank or dark edge there.
        float kb=mod(bits,4.),mb=mod(floor(bits/4.+.01),4.),wear=mix(${A.BASE.street},worn01,known);
        float own=(1.-junction)*step(1e-4,rate),calm=1.-junction,metres=rate>1e-4?(1.-a)/rate:9.,side=sign(vSlush);
        float hw=1./max(rate,1e-4),cm=vSlush*hw,kerb=known*(side<0.?mod(kb,2.):step(1.5,kb))*own,joined=known*(side<0.?mod(mb,2.):step(1.5,mb));
        // The gutter along a kerb, and the asphalt beside it.
        float gut=kerb*(1.-smoothstep(${A.GUTTER}-.5*pix,${A.GUTTER}+.5*pix,metres)),road=1.-gut;
        // Slight changes of asphalt tone between passes of the paver.
        float seams=abs(fract(a*2.)-.5);
        float edge=smoothstep(.88,1.,a)*(1.-joined);
        float variation=.92+.12*n+.05*smoothstep(.17,.21,seams)-.34*edge*(1.-.6*kerb);
        // B1446: Tallinn asphalt. Studded tyres wear two paler ruts into each lane; stone chips show close up;
        // cracks are sealed with black bitumen, dug-up trenches patched with darker asphalt; cast-iron manhole lids
        // lie in the lanes and drain grates at the kerb.
        float rut=1.-smoothstep(.035,.12,min(abs(a-.25),abs(a-.73)));
        variation+=.13*rut*(.6+.8*slushNoise(xz*vec2(1.3,.4)))*(1.-edge)*own;
        // Stones of about a centimetre: pale ones in the dark binder.
        variation+=.22*chips.x-.12*chips.y+.04*(slushNoise(xz*9.)-.5)*(1.-smoothstep(.0035,.01,pix));
        // B1241: old asphalt goes pale; over tens of metres it is lighter or darker where it was laid in another year,
        // and mottled where it wears. All smooth noise, so it breaks the repeat without a texel to shimmer.
        float age=slushNoise(xz*.019+vec2(17.3,5.1)),mottle=slushNoise(xz*.13+vec2(2.7,9.4));
        variation*=1.+calm*((.14+.16*wear)*(age-.5)+.12*wear*(mottle-.5));
        // Frost cracks across the street every few metres, most sealed with a band of bitumen, on an old one some still
        // open; each runs across part of the road or all of it, wavering.
        float tc=floor(run/${A.TRANSVERSE.every}.);vec4 g1=grains(tc,vec4(32.,33.,34.,31.)),g2=grains(tc,vec4(35.,36.,37.,0.));
        float tpos=(tc+.15+.7*g1.x)*${A.TRANSVERSE.every}.;
        float lo=-1.05+.5*g1.y*g1.z,hi=1.05-.5*g2.x*g2.y;
        float tw=mix(.007,.02,step(g2.z,1.-.5*wear));
        float trans=crackLine(abs(run-tpos-.44*(slushNoise(vec2(vSlush*2.3,tc*3.1))-.5)),tw,pix)*step(g1.w,${A.TRANSVERSE.most}*smoothstep(${A.TRANSVERSE.from},${A.TRANSVERSE.to},wear))*step(lo,vSlush)*step(vSlush,hi)*own;
        // The joint between the paver's two passes down the middle opens into a crack along it.
        float longi=crackLine(abs(cm-.2*(slushNoise(vec2(run*.4,7.))-.5)),.011,pix)*smoothstep(1.-.9*wear,1.06-.9*wear,slushNoise(vec2(run*.045,13.)))*step(.25,wear)*own;
        // Alligator cracks: the wheel paths of a worn street craze into cells of about 30 cm, in patches; up close the
        // cells, further off only the darker tone they leave, so nothing sparkles.
        float zone=smoothstep(${A.ALLIGATOR.from},${A.ALLIGATOR.to},wear)*smoothstep(.55,.7,slushNoise(xz*.17+vec2(41.,7.)))*(1.-smoothstep(.04,.12,min(abs(a-.25),abs(a-.73))))*own,craze=0.;
        if(zone>.01&&pix<.06){
          vec2 g=xz/.3,ip=floor(g),fp=fract(g);float d1=9.,d2=9.;
          for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
            vec2 o=vec2(float(i),float(j)),c=ip+o,r=o+vec2(grain(c),grain(c+vec2(517.,293.)))-fp;float dd=dot(r,r);
            if(dd<d1){d2=d1;d1=dd;}else if(dd<d2)d2=dd;
          }
          craze=(1.-smoothstep(.03,.03+5.*pix,sqrt(d2)-sqrt(d1)))*(1.-smoothstep(.02,.06,pix));
        }
        // Patches of fresher, darker asphalt with sealed edges: small cuts (one in some 11 m pieces of each side), a
        // lane resurfaced for 6..24 m (some 41 m stretches), a trench right across (some 53 m stretches). Old streets
        // have more of each.
        float cell=floor(run/${A.PATCH.every}.),ph=hash(vec2(cell,side+5.));
        vec2 at=vec2(run-(cell+.25+.4*hash(vec2(cell,side+8.)))*${A.PATCH.every}.,(vSlush-side*(.3+.4*hash(vec2(cell,side+2.))))/max(rate,1e-4));
        vec2 size=vec2(.8+1.6*grain(vec2(cell,side*3.+40.)),.5+.9*hash(vec2(cell,side+3.)));
        float sc=floor((run+17.)/${A.SECTION.every}.);vec4 gs=grains(sc,side*7.+vec4(51.,52.,50.,0.));
        float sl=6.+18.*gs.x,s0=sc*${A.SECTION.every}.-17.+(${A.SECTION.every}.-sl)*gs.y;
        float tr=floor((run+29.)/${A.TRENCH.every}.);vec4 gt=grains(tr,vec4(62.,63.,61.,0.));
        // A small cut, a section, a trench: how sure each is, how far over its edge this is, how much of it and of its seal.
        vec3 cut=step(vec3(ph,gs.z,gt.z),vec3(${A.PATCH.base},${A.SECTION.base},${A.TRENCH.base})+vec3(${A.PATCH.wear},${A.SECTION.wear},${A.TRENCH.wear})*wear)*own;
        cut.y*=smoothstep(0.,pix,abs(cm)-.03);
        vec3 over=vec3(max(abs(at.x)-size.x,abs(at.y)-size.y),abs(run-s0-sl*.5)-sl*.5,abs(run-(tr*${A.TRENCH.every}.-24.+40.*gt.y))-.35-.4*gt.x);
        vec3 fill=(1.-smoothstep(vec3(-pix),vec3(pix),over))*cut,sealedBy=(1.-smoothstep(vec3(-pix),vec3(pix),over-.04))*cut-fill;
        float fresh=max(max(fill.x,fill.y),max(fill.z,bed.x))*road,sealed=max(max(sealedBy.x,sealedBy.y),max(sealedBy.z,bed.y))*road*(1.-fresh);
        float worn=road*(1.-fresh);
        variation*=(1.-worn*max(max(.4*crack,.6*trans),.5*longi))*(1.-.18*sealed)*(1.-.15*fresh*(.8+.4*slushNoise(xz*2.1)))*(1.-worn*zone*(.06+.2*craze));
        diffuseColor.rgb*=mix(variation,1.,junction);
        // B1712: and its colour pales from new asphalt to worn (asphalt-rules.js PALE); its new patches stay dark.
        diffuseColor.rgb*=mix(vec3(1.),vec3(${A.PALE.rgb.map(F).join(',')}),smoothstep(${F(A.PALE.from)},${F(A.PALE.to)},wear)*(1.-fresh)*(1.-junction));
        // B1278: the gutter: 1 m slabs of a concrete channel, darker down its wet middle and at the kerb's foot; on a
        // worn street weathered, with sand and grit in it.
        float slab=joint(.5-abs(fract(run)-.5),pix,.004,1.),wet=1.-smoothstep(.03,.12,abs(metres-.13));
        vec3 conc=vec3(.2,.196,.185)*(.9+.14*hash(vec2(floor(run),side+21.))*(1.-smoothstep(.08,.3,pix))+.08*(n-.5))*(1.-.35*slab)*(1.-.22*wet)*(1.-.45*(1.-smoothstep(0.,.03,metres)));
        vec3 sand=vec3(.2,.18,.15)*(.75+.5*slushNoise(xz*vec2(3.1,1.3)));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(conc,sand,.55*smoothstep(.4,.9,wear)*smoothstep(.35,.6,slushNoise(xz*.7+5.))),gut);
        // B1284: the crease of shade where the kerb's face meets the road, a hand's width (contact-rules.js CREASE).
        diffuseColor.rgb*=1.-uCrease*${CREASE.dark}*kerb*(1.-smoothstep(0.,${CREASE.kerb}+pix,metres));
      // <winter
        // B1668: winter as the photos of Tallinn's and Helsinki's streets show it: packed white-grey snow; in each lane
        // two dark wet wheel tracks that waver; grey-brown slush thrown up beside them, heaped between them, along the
        // middle and between the lanes; lighter compacted snow from the outer track to the kerb, dark slush at the foot
        // of the bank. A wide road, or a main one (resurfaced often: little wear, asphalt-rules.js), is cleared more,
        // darker and wetter; a side street stays whiter. In a junction or on a car park (no frame) the tracks run every
        // way: wet asphalt mottled with slush.
        float lumpR=slushNoise(xz*2.7)*.55+slushNoise(xz*7.9+3.)*.45,mainR=max(rate>1e-4?smoothstep(${F(SNOW.road.side)},${F(SNOW.road.main)},hw):.3,known*(1.-smoothstep(${F(SNOW.road.often[0])},${F(SNOW.road.often[1])},wear)));
        float lanesN=max(1.,floor(hw/${F(SNOW.road.lane)}+.5)),laneW=hw/lanesN,am=a*hw,li=min(floor(am/laneW),lanesN-1.),lf=am-li*laneW;
        // On the world's own places (the run restarts at each piece of a street), slowly along it.
        float wob=${F(SNOW.road.wobble)}*(slushNoise(xz*.045+vec2(li*7.,side*3.))-.5),gauge=${F(SNOW.road.gauge/2)};
        float dT=min(abs(lf-laneW*.5-wob+gauge),abs(lf-laneW*.5-wob-gauge))+.1*(slushNoise(xz*.8+side)-.5)+.05*(lumpR-.5);
        float trackW=${F(SNOW.road.track)}*(.88+.24*slushNoise(xz*.11+vec2(li,side*5.))),track=(1.-smoothstep(trackW-.1,trackW+.16,dT))*own*(.78+.22*slushNoise(xz*.06+vec2(li*3.,side)));
        float thrown=(1.-smoothstep(trackW+.05,trackW+.5+.25*mainR,dT))*(1.-track)*own;
        float outside=li>lanesN-1.5?smoothstep(.2,1.,lf-laneW*.5-wob-gauge-trackW+.5*(slushNoise(xz*.7+vec2(side,4.))-.5)):0.,foot=kerb*(1.-smoothstep(.18,.45,metres+.15*(lumpR-.5)));
        float db=lanesN>1.5?abs(am-laneW*clamp(floor(am/laneW+.5),1.,lanesN-1.)):9.;
        float ridge=own*max(1.-smoothstep(.15,.45,am+.1*(lumpR-.5)),1.-smoothstep(.12,.4,db+.1*(lumpR-.5)))*(1.-outside);
        vec3 packedR=mix(vec3(${SNOW.road.snow.map(F).join(',')}),vec3(${SNOW.road.cleared.map(F).join(',')}),mainR)*(.88+.2*lumpR+.05*n);
        vec3 brown=vec3(${SNOW.road.slush.map(F).join(',')})*(.8+.4*lumpR),wetR=mix(diffuseColor.rgb*.42,vec3(${SNOW.road.wet.map(F).join(',')}),.6)*(.9+.2*n);
        vec3 winterR=mix(packedR,brown,max(thrown*(.3+.45*mainR),ridge*(.45+.3*mainR))*(.6+.4*lumpR));
        winterR=mix(winterR,snowWhite*${F(SNOW.road.kerb)}*(.92+.1*lumpR),outside*(1.-.45*mainR)*(1.-joined));
        winterR=mix(winterR,mix(wetR,brown*.8,.55*(1.-mainR)),max(track*(.6+.35*mainR),mainR*.55*(1.-outside)*(1.-ridge)*(.45+.55*smoothstep(.2,.8,n))));
        winterR=mix(winterR,vec3(${SNOW.road.foot.map(F).join(',')})*(.8+.4*lumpR),foot*.9*(1.-joined));
        // No frame (a junction, a car park): crossing tracks.
        float cross=smoothstep(.25,.8,slushNoise(xz*.45+vec2(4.,1.))*.6+slushNoise(xz*1.6)*.25+.15*lumpR);
        winterR=mix(winterR,mix(packedR*mix(1.,.8,mainR),mix(wetR,brown,.45),cross*(.4+.35*mainR)),1.-own);
        snowWet=max(track,(1.-own)*cross*.6)*(1.-foot);
        roadBump+=uSnow*(1.-track)*.06*vec2(slushNoise(xz*2.7+7.)-.5,slushNoise(xz*2.7+1.)-.5);
        diffuseColor.rgb=winterR;
      // winter>
      }else if(vSlush<4.){
      // <winter
        // B1668: paint lies under the snow: the carriageway's winter shows through it, save in patches where the
        // traffic has scraped it bare, dirtied.
        if(uSnow>.5&&(vSlush>3.25||slushNoise(xz*1.3+vec2(2.,9.))<${F(SNOW.paint)}))discard; // a red cycle lane (3.5) all of it
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb,vec3(.3,.29,.27),.55),uSnow);
      // winter>
      }
      else if(vSlush<6.){
        // B1446: Tallinn kerbs and pavements. A kerb strip (4.05 at the road to 4.55) is 30 cm of speckled granite in
        // 1 m stones, darker at its face, then a course of charcoal 20 x 10 cm pavers. A path (5) is grey concrete
        // pavers of the same size in 45 degree herringbone, on the world's axes, so overlapping pieces agree.
        // B1645: a street's pavement (5.3 at the road, a tenth more a metre, streets.js walkAt) is laid in the street's
        // frame, metres along its kerb and from it, by the street's wear (ground-detail-rules.js PAVING): pavers,
        // concrete slabs or worn asphalt. Each joint is filtered along its own axis (pulse), so the joints along the
        // street run on to the distance and the ones across fade to their mean, as an anisotropic texture would; the
        // stones' rounded edges tilt the light (roadBump). The kerb's face stands upright (lying 0) and is darker.
        float tone,from=vSlush-4.05;
        vec3 fN=normalize(cross(snowX,snowY));float lying=smoothstep(${F(SNOW.upright[0])},${F(SNOW.upright[1])},abs(fN.y));
        vec2 acrossW=rate>1e-4?grad/rate:vec2(0.),alongW=runRate>1e-4?runG/runRate:vec2(0.);
        if(vSlush<4.6&&from<.3){
          // B1964: the upright face takes its grain along the kerb and up it: from above (x, z) every speck ran down it as a streak.
          bool level=lying>.5;float fine=level?pix:max(pix,abs(snowX.y)+abs(snowY.y));
          float speck=grain((level?xz:vec2(run,vSnowAt.y))*140.),stone=1.-smoothstep(.08,.3,pix);
          tone=.92+.1*(hash(vec2(floor(run),7.))-.5)*stone+(.2*step(.82,speck)-.22*step(speck,.16))*(1.-smoothstep(.0025,.007,fine));
          tone*=(1.-.55*joint(.5-abs(fract(run)-.5),pix,.003,1.))*(1.-.4*(1.-smoothstep(.0,.04,from))*lying)*(1.+.08*smoothstep(.04,.07,from)*(1.-smoothstep(.22,.3,from)));
          tone*=mix(${F(KERB_LOOK.face)},${F(KERB_LOOK.top)},lying);
          // The arris rounds down to the road and catches the light.
          roadBump-=acrossW*${F(KERB_LOOK.arris)}*(1.-smoothstep(0.,${F(KERB_LOOK.round)},from))*lying*(1.-smoothstep(.01,.04,pix));
        }else if(vSlush<4.6){
          float row=floor((from-.3)/.1);vec2 st=vec2(run/.2+.5*row,(from-.3)/.1),c=floor(st),p=fract(st);
          float fade=1.-smoothstep(.008,.03,pix);
          tone=.52+.1*(hash(c+row)-.5)*fade-.25*joint(min(min(p.x,1.-p.x)*.2,min(p.y,1.-p.y)*.1),pix,.003,.1);
        }else if(framed){
          // B1646: what the pavement is made of (ground-detail-rules.js pavementCode): asphalt, its half at the kerb red
          // for bikes behind a white line where it is split, or an old town's cobbles; laid in the street's frame.
          float bike=floor(bits/4.+.01)*.1*known,wear=mix(${F(PAVING.base)},worn01,known),walk=walkOut;
          tone=1.;
          if(abs(walkKind-${F(PAVEMENT.cobbles)})<.5){
            diffuseColor.rgb=stones;
            roadBump+=stoneTilt.x*alongW+stoneTilt.y*acrossW;
          }else{
            tone=tarTone;
            vec3 tar=mix(vec3(${PAVING.asphalt.color[0].map(F).join(',')}),vec3(${PAVING.asphalt.color[1].map(F).join(',')}),wear);
            // The worn edge at the kerb: a dark sealed joint, the asphalt crumbled along it in places.
            float edge=walk-${F(SPLIT.stone)},crumb=smoothstep(.55,.75,slushNoise(vec2(run*1.7,3.)));
            tone*=1.-.35*(1.-smoothstep(${F(PAVING.asphalt.seam)}*(1.+2.*crumb*wear),${F(PAVING.asphalt.seam)}*(1.+2.*crumb*wear)+walkPix.y,edge));
            if(bike>.05){
              float aa=max(walkPix.y,1e-4),cut=edge-bike,onBike=1.-smoothstep(-aa,aa,cut);
              // The white line: the share of the pixel's footprint across it, so it stays a thin line far off.
              float lineW=${F(SPLIT.line/2)},line=clamp((min(cut+aa*.5,lineW)-max(cut-aa*.5,-lineW))/aa,0.,1.);
              tar=mix(tar,vec3(${SPLIT.color.map(F).join(',')})*(.85+.25*wear),onBike);
              tar=mix(tar,vec3(.82,.82,.78),line);
            }
            diffuseColor.rgb=tar;
          }
          // The road's spray greys the first metre; stains of oil and gum, more on an old street.
          tone*=1.-${F(PAVING.spray)}*(1.-smoothstep(.05,.8,walk));
          tone*=1.-${F(PAVING.stain)}*(.5+wear)*smoothstep(.62,.8,slushNoise(xz*.9+vec2(5.,1.)));
        }else{
          // B1646: a footway or a pavement piece without the street's frame, on the world's axes: pavers in 45 degree
          // herringbone on a pedestrian street, an old town's cobbles, else asphalt (a footway with no code).
          if(abs(walkKind-${F(PAVEMENT.pavers)})<.5){
            // B1645: each axis of the joints fades on its own footprint, the ones seen along stay; far off their mean.
            vec2 hp=vec2(xz.x+xz.y,xz.x-xz.y)*7.071,ha=max((abs(vec2(snowX.x+snowX.z,snowX.x-snowX.z))+abs(vec2(snowY.x+snowY.z,snowY.x-snowY.z)))*7.071,vec2(1e-4));vec3 hb=herring(hp);
            float fade=1.-smoothstep(.3,.8,max(ha.x,ha.y));
            vec2 hj=mix((1.-smoothstep(vec2(.02),.02+ha,hb.yz)),vec2(.06),smoothstep(vec2(.3),vec2(1.),ha));
            tone=.84+.14*(hb.x-.5)*fade+.06*n-.28*(hj.x+hj.y-hj.x*hj.y);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),.4);
          }else if(abs(walkKind-${F(PAVEMENT.cobbles)})<.5){
            diffuseColor.rgb=stones;
            roadBump+=stoneTilt;tone=1.;
          }else{
            tone=tarTone; // no lots off the street's frame: they would lie on the world's axes
            diffuseColor.rgb=mix(vec3(${PAVING.asphalt.color[0].map(F).join(',')}),vec3(${PAVING.asphalt.color[1].map(F).join(',')}),mix(${F(PAVING.base)},worn01,known));
          }
          if(vSlush>5.25){
            float walk=clamp((vSlush-5.3)*10.,0.,2.4);
            tone*=1.-${F(PAVING.spray)}*(1.-smoothstep(.05,.8,walk));
          }
        }
        diffuseColor.rgb*=tone;
        if(vSlush<4.6){
      // <winter
          // B964: the plough's bank on the kerb. B1645: in places, more on the charcoal course than on the granite, never
          // on the upright face, which is wet and darker; so the kerb's edge reads in winter.
          float onKerb=lying*smoothstep(.38,.62,slushNoise(vec2(run*.9,from*4.)+3.)+.08*(slushNoise(xz*9.)-.5)+${F(SNOW.kerb-.5)}+.25*step(.3,from));
          diffuseColor.rgb=mix(diffuseColor.rgb,snowWhite*(.88+.1*n),uSnow*onKerb*.92);
          diffuseColor.rgb*=1.-uSnow*(1.-lying)*${F(1-SNOW.wet)};
      // winter>
        }else{
      // <winter
          // B964: winter pavements are gritted. B1668: as the photos show them (Tartu mnt, Maakri, Hämeentie): mostly
          // under packed, trampled snow, off-white to a light beige grey, soft and lumpy with overlapping footprints;
          // worn into a softer, darker, wetter walking lane along the middle (its place and width wandering along the
          // street), brown-grey with sand and grit in it; the snow thicker and whiter along the house wall or the verge
          // (the pavement's outer edge, vReach.y, streets.js edged) and where the bank's snow has slid onto the
          // pavement. Everything soft: no hard-edged patches. A path has no lane, only softer trodden stretches.
          float walk=vSlush>5.25?clamp((vSlush-5.3)*10.,0.,6.5):-1.,edgeAt=-vReach.y;
          // Footprints: dents of a hand or two, overlapping, as tone and as slopes for the light.
          vec2 fq=xz*${F(SNOW.walk.prints)};
          float p0=slushNoise(fq)*.6+slushNoise(fq*2.13+5.3)*.4,px=slushNoise(fq+vec2(.12,0.))*.6+slushNoise((fq+vec2(.12,0.))*2.13+5.3)*.4,pz=slushNoise(fq+vec2(0.,.12))*.6+slushNoise((fq+vec2(0.,.12))*2.13+5.3)*.4;
          float closeUp=1.-smoothstep(.012,.05,pix);
          float lane;
          if(walk>=0.){
            float lo=${F(SNOW.walk.from)},hi=edgeAt>0.?max(lo+.6,edgeAt-.55):lo+2.,lc=lo+min(.5*(hi-lo),${F(SNOW.walk.middle)})+.5*(slushNoise(vec2(run*.03,2.))-.5);
            float lw=min(.5*(hi-lo)+.25,${F(SNOW.walk.lane)}*(.75+.5*slushNoise(vec2(run*.08,4.))));
            lane=(1.-smoothstep(lw*.45,lw+.35,abs(walk-lc)+.35*(slushNoise(xz*1.1+2.)-.5)))*(.5+.5*smoothstep(.25,.7,slushNoise(vec2(run*.05,9.))));
          }else lane=smoothstep(.5,.8,slushNoise(xz*.45+vec2(1.3,8.1))*.7+slushNoise(xz*1.6)*.3)*.7;
          float wallSide=edgeAt>0.&&walk>=0.?1.-smoothstep(.2,1.,edgeAt-walk+.4*(slushNoise(xz*1.7+6.)-.5)):0.;
          float bankSide=walk>=0.?1.-smoothstep(.9,1.7,walk+.4*(slushNoise(xz*1.3)-.5)):0.;
          vec3 packed=vec3(${SNOW.walk.packed.map(F).join(',')})*(.9+.16*(p0-.5)*2.*(1.-.5*lane)+.05*(n-.5));
          vec3 worn=mix(diffuseColor.rgb*.5,vec3(${SNOW.walk.worn.map(F).join(',')}),.7)*(.86+.28*p0);
          vec3 winterW=mix(packed,worn,lane*${F(SNOW.walk.wear)});
          winterW=mix(winterW,snowWhite*(.9+.08*p0),max(wallSide*.85,bankSide*.45)*(1.-lane));
          // Sand and grit: brown-grey specks, many in the lane, a few elsewhere; their mean far off.
          float grit=.05+.3*lane;
          winterW*=1.-mix(grit*.12,.55*specks(xz*28.,grit),closeUp)*vec3(.55,.62,.75);
          diffuseColor.rgb=winterW;
          snowWet=lane*.5;
          roadBump=mix(roadBump,${F(SNOW.walk.relief)}*(1.-.5*lane)*vec2(px-p0,pz-p0)/.12*closeUp,uSnow);
      // winter>
        }
      // B1278: a dropped kerb at a zebra crossing (asphalt-rules.js DROP; slush 6.2 at the road, a tenth more a metre):
      // flush speckled granite, then warning tiles of 30 cm, ochre with rows of studs, gone to their tone far off.
      }else if(vSlush<6.5){
        float m=(vSlush-${A.DROP.code})/${A.DROP.scale},tone;
        if(m<${A.DROP.flush}){
          float speck=grain(xz*140.);
          tone=.97+(.18*step(.82,speck)-.2*step(speck,.16))*(1.-smoothstep(.0025,.007,pix));
          tone*=1.-.5*joint(.5-abs(fract(vAlong)-.5),pix,.003,1.);
        }else{
          vec2 st=vec2(vAlong,m-${A.DROP.flush})/.3,cellT=fract(st),stud=fract(st*5.)-.5;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.36,.12),.85);
          tone=.88+.28*(1.-smoothstep(.17,.25,length(stud)))*(1.-smoothstep(.006,.02,pix))-.3*joint(min(min(cellT.x,1.-cellT.x),min(cellT.y,1.-cellT.y))*.3,pix,.003,.3);
        }
        diffuseColor.rgb*=tone;
      // <winter
        // B1668: a crossing's dropped kerb is trodden to wet, grey-brown slush with grit, lumpy.
        float lumpD=slushNoise(xz*3.1)*.6+slushNoise(xz*7.)*.4;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.5,vec3(${SNOW.walk.worn.map(F).join(',')}),.7)*(.8+.4*lumpD),uSnow*.9);
        snowWet=.5;
      // winter>
      // B1447: a cycle path is smooth asphalt and gets swept, so its colour shows under a dusting of snow.
      }else if(vSlush<8.)diffuseColor.rgb=mix(diffuseColor.rgb*(.93+.1*n),snowWhite,uSnow*(.1+.22*n));
      else if(vSlush>9.5&&vSlush<11.5){
      // <winter
        // B1668: the plough's bank (streets.js bank, snow-bank-rules.js; only laid in winter): white on its top, a
        // little grey; its road-facing side grey-brown, streaked by the spray and grit of the passing cars, dark slush
        // at its foot; the side towards the walkers cleaner. Lumpy: its tone and the light's tilt from noise of its
        // place in the world, height included.
        float across=vSlush-10.,up=vMeet.x,hy=vSnowAt.y;
        float lumpB=slushNoise(xz*2.3+hy*1.7)*.6+slushNoise(xz*6.1-hy*3.1+4.)*.4;
        float streak=slushNoise(vec2(run*4.3,hy*.8))*.65+slushNoise(xz*5.+hy)*.35;
        float roadFace=1.-smoothstep(.3,.55,across+.1*(lumpB-.5));
        float dirt=max(roadFace*(1.-smoothstep(.35,1.05,up+.45*(streak-.5)))*(.5+.5*streak),.35*smoothstep(.55,.8,lumpB));
        vec3 winterB=snowWhite*(.86+.12*lumpB);
        winterB=mix(winterB,vec3(${SNOW.heap.grime.map(F).join(',')})*(.8+.4*lumpB),dirt*${F(SNOW.heap.dirt)});
        winterB=mix(winterB,vec3(${SNOW.road.foot.map(F).join(',')})*(.8+.4*lumpB),roadFace*(1.-smoothstep(.02,.28,up+.25*(lumpB-.5)))*.8);
        winterB*=1.-.45*specks(xz*26.+hy*9.,.04+.3*dirt)*(1.-smoothstep(.01,.04,pix));
        diffuseColor.rgb=winterB;
        // Lumps: the slope of two octaves of noise over the heap, from its neighbours a few centimetres off.
        vec2 bq=xz*1.7+vec2(hy*1.9,-hy*1.3);
        float b0=slushNoise(bq)*.65+slushNoise(bq*2.7+3.)*.35,bx=slushNoise(bq+vec2(.15,0.))*.65+slushNoise((bq+vec2(.15,0.))*2.7+3.)*.35,bz=slushNoise(bq+vec2(0.,.15))*.65+slushNoise((bq+vec2(0.,.15))*2.7+3.)*.35;
        roadBump=${F(SNOW.heap.relief)}*vec2(bx-b0,bz-b0)/.15;
      // winter>
      }
      // B1750: the covers and grates over the road, whatever it is made of; none of it on the other parts of the street.
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.195,.18)*(.85+.3*n),.8*bed.z*(1.-uSnow))*(1.-.45*bed.w*(1.-.5*uSnow));
      // <winter
      // The sewer keeps its cover and a wet ring round it free of snow; a drain keeps its grate.
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.065,.075),.7*max(bed.x,bed.z)*uSnow);
      // winter>
      diffuseColor.rgb=mix(diffuseColor.rgb,iron.rgb,iron.a);`)
    // B1645: the stones' edges, a heaved slab and the kerb's arris tilt the light (world x, z slope).
    // B1668: the snow bank's heap is lit by its shared vertices' normals, smooth, not by the mesh's flat facets.
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(vSlush>9.5&&vSlush<11.5)normal=normalize(vBankN);
      normal=normalize(normal-(viewMatrix*vec4(roadBump.x,0.,roadBump.y,0.)).xyz);`)
    // B1668: the wheel tracks and the trodden lanes are wet: glossier.
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(mix(roughnessFactor,${F(SNOW.gloss)},snowWet*uSnow),.8,iron.a);`)
    // B1249: what only lies there in winter is not even in the other seasons' program: fxc works it all out before it finds
    // out that it is multiplied by nought.
    if(!cover.snow.value)s.fragmentShader=s.fragmentShader.replace(/ *\/\/ <winter\n[^]*?\/\/ winter>\n/g,'')
  },
  // Faces turned to the sky: flat and pitched roofs. B2006: after the corners' colour: laid under it the snow was multiplied by
  // the roof's own tone, so on red tiles it was as red as they are.
  roof(s){
    head(s,'varying float vUp;','vUp=normalize(mat3(modelMatrix)*objectNormal).y;','varying float vUp;')
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,snowWhite,uSnow*.9*smoothstep(.55,.8,vUp));`)
  },
  // B1012: the old town's steep tiles keep some of their red in winter; the snow lies on them in patches, B2006: over most of
  // a gentle slope, less the steeper it is.
  tiles(s){
    head(s,'varying float vUp;varying vec3 vSnowAt;','vUp=normalize(mat3(modelMatrix)*objectNormal).y;vSnowAt=(modelMatrix*vec4(transformed,1.)).xyz;','varying float vUp;varying vec3 vSnowAt;')
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float drift=slushNoise(vSnowAt.xz*.21)*.55+slushNoise(vSnowAt.xz*1.1)*.3+slushNoise(vSnowAt.xz*3.7)*.15,bare=mix(.66,.36,smoothstep(.4,.85,vUp));
      diffuseColor.rgb=mix(diffuseColor.rgb,snowWhite,uSnow*.94*smoothstep(bare,bare+.08,drift)*smoothstep(.3,.5,vUp));`)
  }
}
function head(s,vertexHead,vertexBody,fragmentHead=vertexHead.replace(/attribute[^;]*;/,'')){
  s.vertexShader=vertexHead+'\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n'+vertexBody)
  s.fragmentShader=seasonGLSL(cover.snow.value,cover.autumn.value)+noise+fragmentHead+'\n'+s.fragmentShader
}
// Pavers and asphalt are visible year round, and so is the grass of the ground (B1573). Other surfaces only need
// seasonal shaders.
// B1837: the season is written into the program as constants, so the compiler leaves out what does not show: with the snow
// and the autumn in it the road's took the driver 9 to 17 s on an AMD 780M, by itself longer than all the others, and the
// first picture waited for it; without them 2.5 s. A change of season in play has the seasonal materials made again.
export const seasonGLSL=(snow,autumn)=>`const float uSnow=${F(snow)};const float uAutumn=${F(autumn)};\n`
const seasonal=[]
// B2025: how the key says it. Spring and summer have the same programs, so nothing is made between those two.
const look=()=>'|s'+cover.snow.value+cover.autumn.value
// Gives every seasonal material its key and its program for the season now: those snowy() has seen and their copies in
// the scene (marked by the b891 in their key; what has wrapped the key since is kept in front). undo: takes how each
// was, for dressed().
function reseason(root,undo){
  const all=new Set(),own=look()
  for(let i=seasonal.length;i--;){const m=seasonal[i].deref();if(m)all.add(m);else seasonal.splice(i,1)}
  root?.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)all.add(m)})
  for(const m of all){
    const was=m.customProgramCacheKey,key=was.call(m)
    if(!key.includes('b891'))continue
    const next=key.replace(/(b891[a-z]+)\|s\d\d/g,'$1'+own)
    undo?.push(()=>{m.customProgramCacheKey=was;m.needsUpdate=true})
    m.customProgramCacheKey=()=>next;m.needsUpdate=true
  }
}
function patch(material,kind,wrapped=false){
  // What was put on a waiting material since (the lit windows, the wet) stays on it, after the season's.
  const later=wrapped&&material.onBeforeCompile,key='b891'+kind+look()+(wrapped?material.customProgramCacheKey():'')
  material.onBeforeCompile=later?(s,r)=>{patches[kind](s,r);later.call(material,s,r)}:patches[kind]
  material.customProgramCacheKey=()=>key
  seasonal.push(new WeakRef(material))
}
// B1727: the season can change in play (weather stations); the materials left plain wait in `plain` and get their
// patch (one compile each) when winter or autumn comes (wintry()).
const plain=[]
export function snowy(material,kind){
  if(!active()&&kind!=='road'&&kind!=='ground'){plain.push([material,kind]);return material}
  patch(material,kind)
  return material
}
export function wintry(root){
  cover.snow.value=now.season==='winter'?1:0;cover.autumn.value=now.season==='autumn'?1:0
  reseason(root)
  if(!active())return
  for(const [material,kind] of plain.splice(0)){patch(material,kind,true);material.needsUpdate=true}
}
// B2025: the root's materials as they are in another season, for a compile ahead only (precompile.js); returns the undo.
export function dressed(root,season){
  const was=now.season,snow=cover.snow.value,autumn=cover.autumn.value,undo=[],waiting=plain.slice()
  now.season=season;cover.snow.value=season==='winter'?1:0;cover.autumn.value=season==='autumn'?1:0
  reseason(root,undo)
  const known=seasonal.slice()
  if(active())for(const [m,kind] of plain.splice(0)){
    const own=Object.hasOwn(m,'onBeforeCompile'),make=m.onBeforeCompile,key=m.customProgramCacheKey,had=Object.hasOwn(m,'customProgramCacheKey')
    undo.push(()=>{if(own)m.onBeforeCompile=make;else delete m.onBeforeCompile;if(had)m.customProgramCacheKey=key;else delete m.customProgramCacheKey;m.needsUpdate=true})
    patch(m,kind,true);m.needsUpdate=true
  }
  return ()=>{
    now.season=was;cover.snow.value=snow;cover.autumn.value=autumn
    for(const f of undo.reverse())f()
    seasonal.splice(0,seasonal.length,...known);plain.splice(0,plain.length,...waiting)
  }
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
