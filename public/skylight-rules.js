// B1207, B1208: the sky's light on the city. Pure rules for skylight.js and the tests.
// B1207 skylight: the fill light comes from the sky dome itself (sky-rules.js skyAt). An up-facing surface gets the top
// of the sky and a wall gets the horizon. The ground bounces light from below in its own colour, brighter from snow.
// The night is a dim moonlit blue, an overcast day a flat grey-white. The strength follows the old curve (light-rules.js
// fill, weather), so the sun's key and the shadows keep their balance. Only the colour and the direction change.
// B1208 IBL: on the better tiers (G.quality 0-1) the same sky lights the city image-based. Its diffuse part is a
// LightProbe: the fill sky above (with the sunset's glow on the sun's side and a darker band of houses over the
// horizon) and the ground below, projected on nine spherical harmonics. Every lit material takes its fill from that
// probe instead of the hemisphere light, so a wall facing the sunset gets the warm horizon and the wall opposite does
// not. Its reflections come from a small environment map of the sky as it is seen, without the fill's brightening at
// night. PMREMGenerator filters it into scene.environment, so car paint, glass and wet asphalt mirror the sky. Both are
// made again only when the sky has changed enough (needsRegen). Their strength changes every frame through
// LightProbe.intensity and scene.environmentIntensity, which are uniforms and cost no draw. The low tier keeps the
// hemisphere light, coloured by the same rules.
import {skyAt,duskAt,overcastAt} from './sky-rules.js'
import {fill,nightFill,deep,DUSK} from './light-rules.js'
import {fixed4} from './round.js' // B1982
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)}
const step=(a,b,v)=>smooth((v-a)/(b-a))
export const toLinear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4
const toSrgb=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055
// An sRGB 0xrrggbb as linear [r,g,b] (three.js's working colour space), and back for reading.
export const linear=hex=>[16,8,0].map(s=>toLinear(((hex>>s)&255)/255))
export const hex=rgb=>rgb.map(v=>Math.round(255*clamp(toSrgb(v)))).reduce((a,v)=>a*256+v,0)
export const lum=([r,g,b])=>.2126*r+.7152*g+.0722*b
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),scale=(a,k)=>a.map(v=>v*k)
const tint=c=>{const l=lum(c);return l>1e-9?scale(c,1/l):[1,1,1]}

// The old fill light: a pale blue over a lilac ground. The rooms keep it as they were made with it, and its
// luminance is what the sky's colour is normalised to, so the fill is as bright as before.
export const ROOM={sky:0xc6deff,ground:0xd7bfde}
export const FILL=lum(linear(ROOM.sky))

export const SHAPE={
  // How much of the sky's own colour the light keeps. The rest is its grey. Less by day, so the shade does not turn
  // deep blue, more at dusk (the warm horizon) and at night (the moonlit blue).
  sat:{day:.2,dusk:.24,night:.45,overcast:.12},
  // B1206: at sunset the glow spreads over the sky, so the light from its top takes this much of the horizon's warmth:
  // the shaded streets go a warm violet and not a cold blue. What cars and wet roads mirror keeps the dome's own colours.
  warm:.4,
  // Houses stand over the horizon in a street. The sky just above it is darker, up to height (the direction's y)
  // and by dark at the horizon itself. Cars and wet roads mirror this band.
  skyline:{height:.1,dark:.4},
  // What lies below: the ground's colour in summer (asphalt, grass, stone) and under snow.
  ground:{summer:0x8f8a7c,winter:0xeef2f8},
  // The ground's bounce as a share of the sky's light from above: in sunshine, under an overcast sky or at night.
  // Snow keeps more of it.
  bounce:{summer:{sun:.7,overcast:.56,night:.5},winter:{sun:.96,overcast:.86,night:.8}},
  // How much of the light on the ground is the sun's (its colour tints the bounce) on a clear day.
  sunShare:.65,
  // How much the roofs (against the walls) count when the sky's brightness is matched to the old fill.
  roof:.75,
  // How much of the old fill a room's walls mirror (the rooms were made without reflections; their own walls are
  // often darker than the fill, as in the bar).
  roomMirror:.2,
  // The night's light is a little dimmer than before, the moonlit blue.
  moon:.9,
}
// The strength of the fill (the HemisphereLight's intensity and scene.environmentIntensity): the old curve. Daylight
// from clock.js daylightAt, the light-rules.js fill by day, the clouds take a little and the lightning flashes. A room
// (game) keeps its own. dusk: light-rules.js afterglow, the bright sky over the shaded streets about sunset (B1206).
export function strength({day=1,cloud=0,flash=0,game=false,dusk=0}={}){
  const d=clamp(day),light=.05+.95*d
  const base=(.46+light*1.18)*(game?1:fill(d)*(1-(1-SHAPE.moon)*(1-d))*nightFill(d))+(game?0:DUSK.fill*clamp(dusk)) // B1716
  // B1716: in the deep night the clouds take none of it, they throw the town's light back down.
  return fixed4(base*(1-.23*clamp(cloud)*(game?1:1-deep(d)))+clamp(flash)*1.6)
}
// The sky's colours in the shader's uniforms (linear) from skyAt, with the sun's place (disc: clock.js sunDisc,
// which goes under the horizon at night; without it the light's way).
// flash is left out because it only flashes the strength.
function shape({day=1,cloud=0,snow=false,way={x:0,y:1,z:0},disc=way,sun=0xfff0db}={}){
  const d=clamp(day),s=skyAt({day:d,cloud})
  const o=overcastAt(cloud),{sat:k}=SHAPE,clear=k.night+(k.day-k.night)*d
  const sat=(clear+(k.dusk-clear)*duskAt(d)*(1-o))*(1-o)+k.overcast*o
  return {zenith:linear(s.zenith),mid:linear(s.mid),horizon:linear(s.horizon),glow:linear(s.glow),
    sun:[disc.x,disc.y,disc.z,s.glowStrength],sat:+sat.toFixed(4),gain:1,band:[SHAPE.skyline.height,SHAPE.skyline.dark],
    ground:[0,0,0],room:0,roomSky:scale(linear(ROOM.sky),1/Math.PI),roomGround:scale(linear(ROOM.ground),1/Math.PI),
    // kept for the ground's tint
    _sunTint:linear(sun),_o:o,_d:d,_snow:!!snow}
}
// The sky part of the environment map in direction d (unit {x,y,z}) at a gain of 1, with the houses' band, and how
// much of the ground (0-1) covers it there. The same as envShader below, for the calibration and the tests.
function parts(u,d){
  const h=d.y,a=step(0,.16,h),b=step(.1,.62,h),c=[0,0,0]
  for(let i=0;i<3;i++){const m=u.horizon[i]+(u.mid[i]-u.horizon[i])*a;c[i]=m+(u.zenith[i]-m)*b}
  const fl=Math.hypot(d.x,d.z)||1e-5,sl=Math.hypot(u.sun[0],u.sun[2])||1e-5
  const toward=Math.max((d.x*u.sun[0]+d.z*u.sun[2])/(fl*sl),0)
  const g=u.sun[3]*toward**3*Math.exp(-Math.max(h,0)*9)*step(-.04,.01,h)
  for(let i=0;i<3;i++)c[i]+=(u.glow[i]-c[i])*g
  const l=lum(c),k=1-u.band[1]*(1-step(0,u.band[0],h))
  for(let i=0;i<3;i++)c[i]=(l+(c[i]-l)*u.sat)*k
  return {sky:c,ground:step(.02,-.06,h)}
}
export function envAt(u,d){
  const {sky,ground}=parts(u,d)
  const c=sky.map((v,i)=>v*u.gain*(1-ground)+u.ground[i]*ground)
  return lerp(c,lerp(u.roomGround,u.roomSky,step(-.02,.02,h(d))),u.room)
}
const h=d=>d.y
// Fixed directions evenly over the sphere (a Fibonacci lattice), for the cosine-weighted averages.
const WAYS=(()=>{const n=512,out=[],g=Math.PI*(3-Math.sqrt(5));for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y);out.push({x:Math.cos(g*i)*r,y,z:Math.sin(g*i)*r})}return out})()
// The light that falls on a surface facing n, as a radiance: irradiance / pi. A HemisphereLight's colour times its
// intensity, divided by pi, gives the same.
export function facing(u,n){
  const sum=[0,0,0]
  for(const d of WAYS){const c=n.x*d.x+n.y*d.y+n.z*d.z;if(c>0){const e=envAt(u,d);for(let i=0;i<3;i++)sum[i]+=e[i]*c}}
  return scale(sum,4/WAYS.length) // (4 pi / N) per sample, / pi
}
// The same split in two for the normals up, down and the four sides in one pass: the sky's part at a gain of 1 and
// the ground's share, so the gain and the ground's colour can be solved for.
const NORMALS=[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]
function project(u){
  const out=NORMALS.map(()=>({sky:[0,0,0],ground:0}))
  for(const d of WAYS){
    const p=parts(u,d)
    NORMALS.forEach(([x,y,z],j)=>{const c=x*d.x+y*d.y+z*d.z;if(c<=0)return;const o=out[j],w=c*(1-p.ground);for(let i=0;i<3;i++)o.sky[i]+=p.sky[i]*w;o.ground+=p.ground*c})
  }
  for(const o of out){o.sky=scale(o.sky,4/WAYS.length);o.ground*=4/WAYS.length}
  const side={sky:[0,1,2].map(i=>out.slice(2).reduce((s,o)=>s+o.sky[i],0)/4),ground:out.slice(2).reduce((s,o)=>s+o.ground,0)/4}
  return {up:out[0],down:out[1],side}
}
// The ground's bounce as a share of the fill from above.
export function bounce({day=1,cloud=0,snow=false}={}){
  const b=SHAPE.bounce[snow?'winter':'summer'],o=overcastAt(cloud),d=clamp(day)
  return +(b.night+(b.sun+(b.overcast-b.sun)*o-b.night)*d).toFixed(4)
}
// three.js's nine spherical harmonics (SphericalHarmonics3.getBasisAt) in direction d.
const basis=({x,y,z})=>[.282095,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)]
// The radiance of u projected on them: a LightProbe's coefficients.
export function harmonics(u){
  const sh=Array.from({length:9},()=>[0,0,0]),w=4*Math.PI/WAYS.length
  for(const d of WAYS){const e=envAt(u,d),b=basis(d);for(let k=0;k<9;k++)for(let i=0;i<3;i++)sh[k][i]+=e[i]*b[k]*w}
  return sh.map(c=>c.map(v=>+v.toFixed(6)))
}
// The irradiance a LightProbe with these coefficients gives a surface facing n (three.js shGetIrradianceAt). Divided
// by pi it is facing()'s radiance.
export function irradianceAt(sh,{x,y,z}){
  const k=[.886227,1.023328*y,1.023328*z,1.023328*x,.858086*x*y,.858086*y*z,.743125*z*z-.247708,.858086*x*z,.429043*(x*x-y*y)]
  return [0,1,2].map(i=>sh.reduce((s,c,j)=>s+c[i]*k[j],0))
}
// Everything for one sky. fill: the fill sky's radiance (the shader's uniforms) at a strength of 1. Its gain makes the
// fill on the roofs and on the walls together as bright as the old one (a roof's sky against twice a wall's sky half,
// by SHAPE.roof), so a bright hazy horizon lights the walls more and the roofs less, but the shade overall stays as
// dark. Its ground colour gives the bounce from below. sh: the same as a LightProbe's coefficients. hemi: the
// HemisphereLight's sky and ground colours (linear) for the low tier. env: the reflected sky as it is seen (the dome's
// own colours), with the ground and the houses as dark against it as in the fill. lit is how much of a room's own light
// is mixed in (a room in a house, 1 in the minigames).
export function skylight(at={}){
  const u=shape(at),lit=clamp(at.lit??0),top=u.zenith
  u.zenith=lerp(top,u.horizon,SHAPE.warm*duskAt(u._d)*(1-u._o))
  const P=project(u)
  const mean=SHAPE.roof*lum(P.up.sky)+(1-SHAPE.roof)*2*lum(P.side.sky)
  u.gain=+(mean>1e-9?FILL/Math.PI/mean:1).toFixed(4)
  // The ground: its albedo lit by the sun's colour and the sky's, as bright as the bounce asks from below.
  const albedo=linear(SHAPE.ground[u._snow?'winter':'summer'])
  const light=lerp(tint(P.up.sky),tint(u._sunTint),SHAPE.sunShare*(1-u._o)*u._d)
  const colour=tint(albedo.map((v,i)=>v*light[i]))
  const want=bounce(at)*FILL/Math.PI,k=Math.max(0,(want-u.gain*lum(P.down.sky))/Math.max(P.down.ground,1e-9))
  u.ground=scale(colour,k)
  const on=o=>o.sky.map((v,i)=>Math.PI*(u.gain*v+u.ground[i]*o.ground))
  u.room=lit
  for(const k of Object.keys(u))if(k[0]==='_')delete u[k]
  const room=[linear(ROOM.sky),linear(ROOM.ground)],bright=strength({game:true})*SHAPE.roomMirror
  const env={...u,zenith:top,gain:1,sat:1,ground:scale(u.ground,1/u.gain),roomSky:scale(u.roomSky,bright),roomGround:scale(u.roomGround,bright)}
  return {fill:u,sh:harmonics(u),env,hemi:{sky:lerp(on(P.up),room[0],lit),ground:lerp(on(P.down),room[1],lit)},wall:lerp(on(P.side),lerp(room[0],room[1],.5),lit)}
}
// The strength of the reflected sky: as it is, flashed by the lightning.
export const mirrorStrength=({flash=0}={})=>fixed4(1+1.6*clamp(flash))
// The same environment shader as envAt, drawn on the inside of a sphere round the PMREM camera. vWay is the direction.
export const envShader=`uniform float envGain;
uniform float envSat;
uniform float envRoom;
uniform vec2 envBand;
uniform vec3 envGround;
uniform vec3 envRoomSky;
uniform vec3 envRoomGround;
varying vec3 vWay;
void main() {
	vec3 d = normalize( vWay );
	vec3 c = skyAt( d );
	float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	c = mix( vec3( l ), c, envSat ) * envGain;
	c *= 1.0 - envBand.y * ( 1.0 - smoothstep( 0.0, envBand.x, d.y ) );
	c = mix( c, envGround, smoothstep( 0.02, -0.06, d.y ) );
	c = mix( c, mix( envRoomGround, envRoomSky, smoothstep( -0.02, 0.02, d.y ) ), envRoom );
	gl_FragColor = vec4( c, 1.0 );
}`

// When the map is drawn again: the daylight, the clouds or a room's light moved this far, or the sun's glow by this
// many degrees, and at least every seconds apart. Snow or a minigame coming or going is drawn at once. The
// lightning only flashes the strength.
export const REGEN={day:.03,cloud:.06,lit:.1,sun:6,every:1.5}
export const keyOf=({day=1,cloud=0,lit=0,snow=false,game=false,way={x:0,y:1,z:0},disc=way}={})=>{
  return {day:clamp(day),cloud:clamp(cloud),lit:clamp(lit),snow:!!snow,game:!!game,sun:[disc.x,disc.y,disc.z],glow:skyAt({day:clamp(day),cloud}).glowStrength}
}
export function needsRegen(last,now,since=Infinity){
  if(!last)return true
  if(last.snow!==now.snow||last.game!==now.game)return true
  if(since<REGEN.every)return false
  if(Math.abs(last.day-now.day)>REGEN.day||Math.abs(last.cloud-now.cloud)>REGEN.cloud||Math.abs(last.lit-now.lit)>REGEN.lit)return true
  const dot=last.sun.reduce((s,v,i)=>s+v*now.sun[i],0),angle=Math.acos(Math.max(-1,Math.min(1,dot)))*180/Math.PI
  return Math.max(last.glow,now.glow)>.01&&angle>REGEN.sun
}

// The tiers: 0 and 1 the environment map with the hemisphere as the fallback for the few materials outside it, 2 and
// lower only the hemisphere. A new tier must hold for SWITCH seconds, as switching recompiles the standard materials.
export const tierOf=q=>(q|0)<=1?'ibl':'hemi'
export const SWITCH=4
// The map's cube face (pixels). The same on both tiers, so a step between them recompiles nothing.
export const SIZE=64

// The reflections per material class, so nothing turns to chrome. A metal (metalness from .35 to .6 and more)
// mirrors less of the sky, as the cartoon metals were made dark without it. A rough surface (roughness from .55 to
// .9: asphalt, plaster, grass) keeps only a little of its grazing sheen, which would otherwise grey the streets far
// off. A see-through material (glass, opacity under .99) mirrors a little less. Glossy surfaces (car paint, glass,
// wet asphalt, whose roughness wet.js lowers) mirror what their roughness gives.
export const ENV_CLASS={metal:{from:.35,to:.6,spec:.55},matte:{from:.55,to:.9,spec:.3},glass:.85,paint:.6}
export const specular=(metalness=0,roughness=.5,opacity=1)=>{
  const {metal,matte}=ENV_CLASS
  return +((1+(metal.spec-1)*step(metal.from,metal.to,metalness))*(1+(matte.spec-1)*step(matte.from,matte.to,roughness))*(opacity<.99?ENV_CLASS.glass:1)).toFixed(4)
}
// The hand-made sky mirrors of the car glass (car-shine.js) and the wet surfaces (wet.js) are weaker when the real
// reflection is there, so they do not mirror twice.
export const fakeMirror=ibl=>ibl?.5:1
// A wet surface (wet.js) mirrors this share of the sky where it is seen from above, and more of it towards the
// grazing view near the horizon (Schlick's fifth power, in the shader): by day a wet road stays dark with a sheen far
// off, at night the sky it mirrors is dark anyway. Car paint (car-shine.js) mirrors ENV_CLASS.paint of it.
export const wetEnv=day=>fixed4(1-.8*clamp(day))
// three.js's shader chunks with the skylight. With the probe in the scene (the better tiers) it is the fill and the
// hemisphere light is not added again (it stays for ao.js and the low tier). A standard material with the environment
// map takes no diffuse light from the map: its fill (the probe's) goes in as the irradiance of the physical model
// instead, which shares it between the diffuse and the gloss. Its reflections are scaled by the class.
const n=v=>(+v).toFixed(4)
export function patchChunks(chunks){
  const hemi='#if ( NUM_HEMI_LIGHTS > 0 )'
  if(!chunks.lights_fragment_begin.includes(hemi))throw new Error('skylight: three.js shader chunks changed')
  return {lights_fragment_begin:chunks.lights_fragment_begin.replace(hemi,hemi+' && ! defined( USE_LIGHT_PROBES )'),...patchMaps(chunks)}
}
// The part of it that our own renderer draws with too (sky-mirror-rules.js skyGlsl).
export function patchMaps(chunks){
  const {metal,matte}=ENV_CLASS
  const diffuse='iblIrradiance += getIBLIrradiance( geometryNormal );',ibl='radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );'
  if(!chunks.lights_fragment_maps.includes(ibl)||!chunks.lights_fragment_maps.includes(diffuse))throw new Error('skylight: three.js shader chunks changed')
  return {
    // B1742: by night a wet surface is rough to the moon (wet.js), but the sky it mirrors stays as sharp as it was.
    lights_fragment_maps:'#if defined( SKY_ENV_WET ) && defined( STANDARD )\n\tmaterial.roughness = max( material.roughness - skyEnvCalm, 0.0525 );\n#endif\n'+chunks.lights_fragment_maps.replace(diffuse,'iblIrradiance += irradiance;\n\t\tirradiance = vec3( 0.0 );').replace(ibl,ibl.slice(0,-1)+
      ` * mix( 1.0, ${n(metal.spec)}, smoothstep( ${n(metal.from)}, ${n(metal.to)}, metalnessFactor ) )`+
      ` * mix( 1.0, ${n(matte.spec)}, smoothstep( ${n(matte.from)}, ${n(matte.to)}, material.roughness ) )`+
      ` * mix( ${n(ENV_CLASS.glass)}, 1.0, step( 0.99, diffuseColor.a ) );`+
      // A material's own patch may scale it further: wet.js (skyEnvWet, by the view's angle), car-shine.js (skyEnvPaint).
      // B1814: the houses in front of that sky, where the material asks for them (mirror-rules.js cityShader).
      // B1249: and the street in front of it on the wet ground (wetStreet, wet.js: colour times share, share).
      // cityGlass: how much of the pixel is such glass and what it mirrors straight on, set by the material's own patch.
      `\n\t#ifdef CITY_MIRROR\n\t\tmaterial.specularColor = material.specularColorBlended = mix( material.specularColorBlended, vec3( 0.9, 0.95, 1.0 ), cityGlass );\n\t\tradiance = cityMirror( radiance, geometryViewDir, geometryNormal, material.roughness );\n\t#endif`+
      `\n\t#ifdef SKY_ENV_WET\n\t\tradiance = radiance * ( 1.0 - wetStreet.a ) + wetStreet.rgb;\n\t\tradiance *= mix( skyEnvWet, 1.0, pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 5.0 ) );\n\t#endif`+
      `\n\t#ifdef SKY_ENV_PAINT\n\t\tradiance *= skyEnvPaint;\n\t#endif`)
  }
}
