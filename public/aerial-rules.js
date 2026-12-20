// B1253, B1254: aerial perspective. Pure, for aerial.js (the fog chunks every lit, basic and sprite material, the sea
// and the skyline share) and the tests. Between the eye and a far house the air scatters the sky's light into the
// view: the house takes on the colour of the sky low on the horizon the way it is seen (warmer on the sun's side at
// dusk, a pale blue-grey by day, a dark blue at night), its colours fade towards grey and its blacks lift towards
// that haze. Nothing for the first `start` metres and little within a street's length, so the near and middle range
// stay clear (B1436: no blue veil), most from 200 m to the fog's end. The air is thickest low down: the haze is
// summed along the ray through a density that falls with height above the low ground around the camera (mist.js
// samples it), so from a roof or a plane looking down the city stays sharp. Past the fog's end nothing is added (the
// skyline, B1286, takes over with its own haze from there). The fog itself then takes on the sky's colour in its
// direction too (the dome's gradient, sky-rules.js), so a house going into the fog goes into the sky behind it.
import {skyShader,duskAt} from './sky-rules.js'

const clamp=v=>Math.max(0,Math.min(1,v))
// start: clear metres before any haze; density: per metre on low ground on a clear day; scale: the height in which
// the density falls to a third (e); most: the most of a colour the haze replaces (the fog does the rest); desat: the
// most saturation lost far off; gain: how much faster the colour goes than the light comes (B1254).
export const AIR={start:40,density:.0013,scale:90,most:.85,desat:.5,gain:1.8}
// Per condition: the night's share of the day's haze, the low sun's extra, cloud, rain and falling snow, winter's
// clear frost and the dawn mist (mist-rules.js strength) on top.
export const WEATHER={night:.45,dusk:.25,cloud:.3,rain:1.6,snow:2.4,winter:.85,mist:.6}
// How much of the sky's middle (about 9° up, bluer) is in the haze colour: more at night, little in the sunset.
export const TINT={day:.14,night:.3,dusk:.6}

// This frame's haze for the daylight 0-1 (clock.js daylightAt), the forecast's cloud and rain 0-1 (weather.js; in
// winter its rain is snowfall), the season and the dawn mist 0-1.
export function airAt({day=1,cloud=0,rain=0,snow=false,season='spring',mist=0}={}){
  const d=clamp(day),dusk=duskAt(d),wet=clamp(rain)
  let k=WEATHER.night+(1-WEATHER.night)*d
  k*=(1+WEATHER.dusk*dusk)*(1+WEATHER.cloud*clamp(cloud))*(1+(snow?WEATHER.snow:WEATHER.rain)*wet)*(1+WEATHER.mist*clamp(mist))
  if(season==='winter')k*=WEATHER.winter
  const tint=(TINT.night+(TINT.day-TINT.night)*d)*(1-TINT.dusk*dusk)
  return {density:+(AIR.density*k).toFixed(6),desat:+Math.min(.8,AIR.desat*(.55+.45*d)*(1+.4*wet)).toFixed(4),
    tint:+tint.toFixed(4),most:AIR.most}
}
// Binoculars push the fog out five times (boats.js), the camp in the woods pulls it in (kutse.js): the haze follows,
// per metre, the fog the weather alone would give (weather.js visibility) against the fog there is.
export const stretch=(weatherFar,fogFar)=>Math.max(.15,Math.min(3,weatherFar/Math.max(1,fogFar)))

// The haze's optical depth along a ray of `length` metres from height y0 to y1 (base: the low ground), counted up to
// `end` (the fog's end): the same sum as the shader below.
export function depthOf({density,base=0,start=AIR.start,scale=AIR.scale},y0,y1,length,end=Infinity){
  const far=Math.min(length,end),run=far-start
  if(run<=0||!(density>0))return 0
  const a=Math.max(y0-base,0)/scale,b=Math.max(y0+(y1-y0)*far/Math.max(length,1e-3)-base,0)/scale
  const mean=Math.abs(b-a)<1e-3?Math.exp(-a):(Math.exp(-a)-Math.exp(-b))/(b-a)
  return density*run*mean
}
// How much of the colour the haze replaces, and how much of its saturation goes, at optical depth t.
export const hazeOf=(t,most=AIR.most)=>most*(1-Math.exp(-t))
export const greyOf=(t,desat,gain=AIR.gain)=>desat*(1-Math.exp(-t*gain))
// One colour [r,g,b] 0-1 seen through t of haze of colour [r,g,b]: greyed, then the haze laid over it.
export function seen(c,haze,t,{desat=AIR.desat,most=AIR.most}={}){
  const y=.2126*c[0]+.7152*c[1]+.0722*c[2],g=greyOf(t,desat),h=hazeOf(t,most)
  return c.map((v,i)=>{const grey=v+(y-v)*g;return grey+(haze[i]-grey)*h})
}

// The shaders. The sky's gradient as the dome has it, under the aerial* uniforms, in linear light; written out in
// the colour space of the target (three.js's linearToOutputTexel), as the fog colour already is.
const sky=skyShader.replace(/\bsky(Zenith|Mid|Horizon|Glow|Sun)\b/g,'aerial$1').replace(/\bskyAt\b/g,'aerialSkyLinear')
// aerialAir: density per metre, start, scale height, base height. aerialTone: most, desat, gain, tint (x 0: all off).
export const glsl=`${sky}
uniform vec4 aerialAir;
uniform vec4 aerialTone;
varying vec3 vAerialWay;
vec3 aerialSky( vec3 d ) {
	return linearToOutputTexel( vec4( aerialSkyLinear( d ), 1.0 ) ).rgb;
}
float aerialDepth( vec3 way, float end ) {
	float len = length( way ), far = min( len, end ), run = far - aerialAir.y;
	if ( run <= 0.0 || aerialAir.x <= 0.0 ) return 0.0;
	float a = max( cameraPosition.y - aerialAir.w, 0.0 ) / aerialAir.z;
	float b = max( cameraPosition.y + way.y * far / max( len, 1e-3 ) - aerialAir.w, 0.0 ) / aerialAir.z;
	float mean = abs( b - a ) < 1e-3 ? exp( - a ) : ( exp( - a ) - exp( - b ) ) / ( b - a );
	return aerialAir.x * run * mean;
}
vec3 aerialHaze( vec3 c, vec3 way, float end ) {
	float t = aerialDepth( way, end );
	if ( t <= 0.0 ) return c;
	c = mix( c, vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), aerialTone.y * ( 1.0 - exp( - t * aerialTone.z ) ) );
	vec3 haze = mix( aerialSkyLinear( vec3( way.x + 1e-4, 0.0, way.z ) ), aerialMid, aerialTone.w );
	return mix( c, linearToOutputTexel( vec4( haze, 1.0 ) ).rgb, aerialTone.x * ( 1.0 - exp( - t ) ) );
}`
// Into three.js's fog chunks (aerial.js). The world-space way from the eye, from the view position turned back by
// the view matrix (as mist.js finds the height); the haze before the fog (and the mist), the fog's colour after.
export const chunks={
  parsVertex:'\n#ifdef USE_FOG\n\tvarying vec3 vAerialWay;\n#endif',
  vertex:'\n#ifdef USE_FOG\n\tvAerialWay = vec3( dot( viewMatrix[ 0 ].xyz, mvPosition.xyz ), dot( viewMatrix[ 1 ].xyz, mvPosition.xyz ), dot( viewMatrix[ 2 ].xyz, mvPosition.xyz ) );\n#endif',
  parsFragment:`\n#ifdef USE_FOG\n${glsl}\n#endif`,
  haze:`\t#ifdef FOG_EXP2
\t\tfloat aerialEnd = 1e6;
\t#else
\t\tfloat aerialEnd = fogFar;
\t#endif
\tif ( aerialTone.x > 0.0 ) gl_FragColor.rgb = aerialHaze( gl_FragColor.rgb, vAerialWay, aerialEnd );
`,
  // mix(c, fog, f) + f·(sky − fog) is mix(c, sky, f): the fog's colour swapped without touching its line (mist.js).
  sky:'\tif ( aerialTone.x > 0.0 ) gl_FragColor.rgb += fogFactor * ( aerialSky( vAerialWay ) - fogColor );\n',
}
// The fog chunk with both in: the haze after the fog factor is found, the sky colour at the very end.
export function patchFog(fragment){
  const at=fragment.indexOf('\t#endif\n'),end=fragment.lastIndexOf('#endif')
  if(at<0||end<=at)throw Error('aerial: fog_fragment has changed')
  const mid=at+'\t#endif\n'.length
  return fragment.slice(0,mid)+chunks.haze+fragment.slice(mid,end)+chunks.sky+fragment.slice(end)
}
// The skyline's own haze beyond the fog's end (skyline-rules.js haze) already counts the air up to there: with the
// aerial haze a (up to the fog's end) laid first, it keeps only what is left, so together they make the larger one.
export const skylineHaze=(h,a,beyond)=>beyond?Math.max(0,(h-a)/Math.max(1-a,1e-3)):h
