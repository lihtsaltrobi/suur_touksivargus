// B1541: the sky's colours by the hour and the weather. Pure, for view.js (the sky dome, the fog and the clouds),
// puddle.js and the tests. By day a clear blue from the hazy horizon up, at dusk and dawn a purple-blue top over an
// orange-pink horizon with a warm glow where the sun went down, and clouds lit from below in pink and lilac; at night
// a dark blue with dim clouds. Overcast, rain and snow grey it all and take the warm colours away. The fog is the
// colour of the horizon, so far houses fade into the sky behind them, also at dusk. Colours are sRGB hex numbers;
// the dome and the clouds are not tone mapped (B1573), so they show as they are written here.
import {dayFog} from './light-rules.js'
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)}
export const mix=(a,b,t)=>{const c=[16,8,0].map(s=>Math.round(((a>>s)&255)+(((b>>s)&255)-((a>>s)&255))*clamp(t)));return (c[0]<<16)|(c[1]<<8)|c[2]}
// The sky from the horizon (fog) through the middle (about 9° up) to the top. B1715: the day's top is the guide's
// zenith (docs/art-direction.md) and its middle a calm blue between it and the horizon, not a loud cyan.
export const sky={
  day:{zenith:0x4a8fd8,mid:0x9cc3e6,horizon:dayFog},
  dusk:{zenith:0x28347e,mid:0x8064ae,horizon:0xec9f8a},
  night:{zenith:0x0c1430,mid:0x141c3a,horizon:0x1e2848}, // B1716: the guide's
}
// Where the sun went down (or comes up) the horizon glows orange.
export const glow=0xffa26c
// The clouds' facets: those facing up, sideways and down, and a warm rim on the sides turned to the low sun.
export const cloudTone={
  day:{top:0xffffff,side:0xdbe0f1,under:0xbcc4de,rim:0x161616},
  dusk:{top:0xa38fd6,side:0xc994c8,under:0xf7a2b4,rim:0x50301c},
  night:{top:0x283050,side:0x1d2440,under:0x221e33,rim:0x000000},
}
// Overcast greys by day and by night, for the sky and for the clouds; the lightning's flash.
export const grey={sky:[0x22252c,0xa0aab8],cloud:[0x32363e,0xc6ccd5]},flash=0xddeaff
// How much of the sunset's colours (0–1) at daylight `day` (clock.js daylightAt): all with the sun on the
// horizon (daylight ½, 21:00 and 05:00), none by full day or at night.
export const duskAt=day=>+smooth(1.15*4*clamp(day)*(1-clamp(day))).toFixed(4)
// How grey the weather makes the sky (0–1) at cloud 0–1 from the forecast (weather.js): a few clouds hardly, an
// overcast or rainy sky almost wholly.
export const overcastAt=cloud=>+smooth(1.4*clamp(cloud)).toFixed(4)
// A colour by the daylight between night and day, warmed by the sunset and greyed by the weather; flash 0–1 is
// the lightning. Under an overcast sky there is no sunset to see.
function paint(tones,k,day,cloud,flashing,greys){
  const d=clamp(day),o=overcastAt(cloud),w=duskAt(d)*(1-o)
  const c=mix(mix(tones.night[k],tones.day[k],d),tones.dusk[k],w)
  return mix(mix(c,mix(greys[0],greys[1],d),.85*o),flash,.5*clamp(flashing))
}
export function skyAt({day=1,cloud=0,flash:flashing=0}={}){
  const out={}
  for(const k of ['zenith','mid','horizon'])out[k]=paint(sky,k,day,cloud,flashing,grey.sky)
  // The glow is the low sun's own: clouds hide it.
  out.glow=glow;out.glowStrength=+(.6*duskAt(clamp(day))*(1-overcastAt(cloud))**2).toFixed(4)
  out.fog=out.horizon
  return out
}
export function cloudsAt({day=1,cloud=0,flash:flashing=0}={}){
  const out={}
  for(const k of ['top','side','under'])out[k]=paint(cloudTone,k,day,cloud,flashing,grey.cloud)
  const d=clamp(day)
  out.rim=mix(mix(cloudTone.night.rim,cloudTone.day.rim,d),cloudTone.dusk.rim,duskAt(d)*(1-overcastAt(cloud)))
  return out
}
// Where the sun looks to be for the sky: the way of the light (clock.js sunWay) round the compass, but low on the
// horizon at dusk and dawn and under it at night, as the light itself never goes down (the moon takes over).
export function sunInSky(way,day=1){
  const flat=Math.hypot(way.x,way.z)||1,up=-.12+.62*clamp(day)**2,across=Math.sqrt(1-up*up)
  return {x:way.x/flat*across,y:up,z:way.z/flat*across}
}
// The same gradient in the shaders (view.js): d is the direction from the eye, skySun.w the glow's strength.
export const skyShader=`uniform vec3 skyZenith;
uniform vec3 skyMid;
uniform vec3 skyHorizon;
uniform vec3 skyGlow;
uniform vec4 skySun;
vec3 skyAt( vec3 d ) {
	d = normalize( d );
	float h = d.y;
	vec3 c = mix( skyHorizon, skyMid, smoothstep( 0.0, 0.16, h ) );
	c = mix( c, skyZenith, smoothstep( 0.1, 0.62, h ) );
	float toward = max( dot( normalize( d.xz + vec2( 1e-5 ) ), normalize( skySun.xz + vec2( 1e-5 ) ) ), 0.0 );
	float g = skySun.w * toward * toward * toward * exp( - max( h, 0.0 ) * 9.0 ) * smoothstep( -0.04, 0.01, h );
	return mix( c, skyGlow, g );
}`
