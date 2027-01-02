// B1541: the sky's colours by the hour and the weather. Pure, for view.js (the sky dome, the fog and the clouds),
// puddle.js and the tests. By day a clear blue from the hazy horizon up, at dusk and dawn a purple-blue top over an
// orange-pink horizon with a warm glow where the sun went down, and clouds lit from below in pink and lilac; at night
// a dark blue with dim clouds. Overcast, rain and snow grey it all and take the warm colours away. The fog is the
// colour of the horizon, so far houses fade into the sky behind them, also at dusk. Colours are sRGB hex numbers;
// the dome and the clouds are not tone mapped (B1573), so they show as they are written here.
import {dayFog} from './light-rules.js'
import {fixed4} from './round.js' // B1982
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)}
// B1982: no list for the three colours: it is asked some twenty times a picture.
const part=(a,b,s,t)=>{const u=a>>s&255;return Math.round(u+((b>>s&255)-u)*t)}
export const mix=(a,b,t)=>{t=clamp(t);return part(a,b,16,t)<<16|part(a,b,8,t)<<8|part(a,b,0,t)}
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
// B1257: by day too: `shade` is what is left of the colour on the side turned from the light (0 none lost), a soft blue-grey.
export const cloudTone={
  day:{top:0xffffff,side:0xdbe0f1,under:0xbcc4de,rim:0x2a2822},
  dusk:{top:0xa38fd6,side:0xc994c8,under:0xf7a2b4,rim:0x50301c},
  night:{top:0x283050,side:0x1d2440,under:0x221e33,rim:0x000000},
}
// B2432: what a full moon gives them: their tops and, on the sides turned to it, a silver rim.
export const moonTone={top:0x56648f,rim:0x46557c}
// Overcast greys by day and by night, for the sky and for the clouds; the lightning's flash.
export const grey={sky:[0x22252c,0xa0aab8],cloud:[0x32363e,0xc6ccd5]},flash=0xddeaff
// B2432: in a downpour and a thunderstorm (cloud over .55) it goes darker still, a slate blue overhead and under the clouds: what each part keeps of its light.
export const heavy={zenith:.64,mid:.76,horizon:.92,top:.78,side:.64,under:.48}
const slate=(hex,k,cloud)=>{const t=smooth((clamp(cloud)-.45)/.5);return t?mix(hex,mix(0x0c1420,hex,heavy[k]),t):hex}
// How much of the sunset's colours (0–1) at daylight `day` (clock.js daylightAt): all with the sun on the
// horizon (daylight ½, 21:00 and 05:00), none by full day or at night.
export const duskAt=day=>fixed4(smooth(1.15*4*clamp(day)*(1-clamp(day))))
// How grey the weather makes the sky (0–1) at cloud 0–1 from the forecast (weather.js): a few clouds hardly, an
// overcast or rainy sky almost wholly.
export const overcastAt=cloud=>fixed4(smooth(1.4*clamp(cloud)))
// A colour by the daylight between night and day, warmed by the sunset and greyed by the weather; flash 0–1 is
// the lightning. Under an overcast sky there is no sunset to see.
function paint(tones,k,day,cloud,flashing,greys){
  const d=clamp(day),o=overcastAt(cloud),w=duskAt(d)*(1-o)
  const c=mix(mix(tones.night[k],tones.day[k],d),tones.dusk[k],w)
  return mix(mix(c,mix(greys[0],greys[1],d),.85*o),flash,.5*clamp(flashing))
}
export function skyAt({day=1,cloud=0,flash:flashing=0}={}){
  const out={}
  for(const k of ['zenith','mid','horizon'])out[k]=slate(paint(sky,k,day,cloud,flashing,grey.sky),k,cloud)
  // The glow is the low sun's own: clouds hide it.
  out.glow=glow;out.glowStrength=fixed4(.6*duskAt(clamp(day))*(1-overcastAt(cloud))**2)
  out.fog=out.horizon
  return out
}
// moon: its light on them, 0 none to about 1.4 (clock.js phaseLight).
export function cloudsAt({day=1,cloud=0,flash:flashing=0,moon=0}={}){
  const out={}
  for(const k of ['top','side','under'])out[k]=slate(paint(cloudTone,k,day,cloud,flashing,grey.cloud),k,cloud)
  const d=clamp(day)
  const silver=clamp(moon/1.4)*(1-d)*(1-overcastAt(cloud))
  out.top=mix(out.top,moonTone.top,.6*silver)
  out.rim=mix(mix(mix(cloudTone.night.rim,moonTone.rim,silver),cloudTone.day.rim,d),cloudTone.dusk.rim,duskAt(d)*(1-overcastAt(cloud)))
  // How dark the side away from the light goes: under an overcast sky there is no such side.
  out.shade=fixed4((.08+.15*d)*(1-.85*overcastAt(cloud)))
  return out
}
// B1206: the sun and the moon in the sky (clock.js sunDisc, moonDisc), drawn by the dome's shader where the light comes
// from. size: the radius in radians, a few times the real one so it reads at this scale, larger low over the horizon.
export const SUN={high:.021,low:.036,tone:[0xffe2a8,0xfff4d8],set:0xff7a3c}
export const MOON={size:.03,tone:0xdfe8ff}
// B2432: its seas where they are, [right, up, radius] of the disc seen from the north (Imbrium, Serenitatis, Tranquillitatis, Crisium, Fecunditatis,
// Nectaris, Procellarum twice, Humorum, Nubium, Insularum, Vaporum, Frigoris), and its bright young craters (Tycho, Copernicus, Kepler, Aristarchus).
export const SEAS=[[-.23,.52,.31],[.26,.46,.2],[.5,.13,.23],[.81,.29,.1],[.75,-.14,.15],[.54,-.28,.1],[-.7,.2,.24],[-.55,-.07,.19],[-.56,-.41,.11],[-.26,-.36,.18],[-.34,-.1,.16],[.05,.21,.09],[-.02,.84,.07]]
export const CRATERS=[[-.14,-.68,.07],[-.34,.17,.06],[-.61,.14,.04],[-.67,.4,.04]]
// at: {up: the sine of the body's height, day, cloud, room}. sun: {size, tone (hex), show 0..1}; moon: show 0..1, pale in
// the evening sky and gone by day. Clouds hide both: the drawn ones stand before them, an overcast sky has neither.
// B2432: halo 0..1: thin cloud spreads the moon's light round it.
export function bodiesAt({sunUp=1,moonUp=-1,day=1,cloud=0,room=false}={}){
  const grey=overcastAt(cloud),clear=room?0:(1-grey)**3,low=1-smooth(sunUp/.65),red=1-smooth(sunUp/.42)
  return {size:fixed4(SUN.high+(SUN.low-SUN.high)*low),tone:mix(mix(SUN.tone[1],SUN.tone[0],low),SUN.set,red),
    sun:fixed4(clear*smooth((sunUp+.06)/.05)),moon:fixed4((room?0:(1-grey)**1.7)*smooth((moonUp+.02)/.12)*(1-smooth((clamp(day)-.1)/.75))),halo:fixed4(4*grey*(1-grey))}
}
// In the dome's shader alone (view.js): the clouds, the haze, the water and the mirrored sky keep skyAt. d: the unit
// direction from the eye, c: the sky there (linear). The horizon cuts the discs. The sun's glow lies round it in the air,
// the moon's phase is the sun's light on a ball.
// B2432: a face with its seas and craters, turned as it crosses the sky (its north to the Pole Star); by the line between light and dark the craters throw
// shade; the dark side has the earth's light; in thin cloud a bright patch and a wide faint ring. moonLook: the light's way, across and towards us, the halo, the light by phase.
const n3=v=>v.toFixed(3).replace('-','- ')
export const bodiesShader=`uniform vec4 sunAt;
uniform vec4 sunDisc;
uniform vec4 moonAt;
uniform vec4 moonLook;
float moonSea( vec2 p, float x, float y, float r ) { return smoothstep( r * 0.55, r * 1.45, distance( p, vec2( x, y ) ) ); }
vec3 skyBodies( vec3 d, vec3 c ) {
	float over = smoothstep( - 0.006, 0.004, d.y );
	if ( sunAt.w > 0.0 ) {
		float a = distance( d, sunAt.xyz ), r = sunDisc.w;
		c += sunDisc.rgb * ( sunAt.w * ( 0.4 * exp( - a * a / ( r * r * 9.0 ) ) + 0.13 * exp( - a * 5.5 ) ) * ( 0.4 + 0.6 * over ) );
		c = mix( c, sunDisc.rgb * 1.6 + vec3( 0.0, 0.12, 0.1 ), sunAt.w * over * ( 1.0 - smoothstep( r - 0.0022, r + 0.0008, a ) ) );
	}
	if ( moonAt.w > 0.0 ) {
		float a = distance( d, moonAt.xyz );
		float ring = ( a - 0.38 ) * ( a > 0.38 ? 14.0 : 45.0 );
		c += vec3( 0.16, 0.2, 0.3 ) * ( moonAt.w * moonLook.w * over * ( 0.3 * exp( - a * 26.0 ) + 0.12 * exp( - a * 6.0 ) + moonLook.z * ( 0.75 * exp( - a * a * 90.0 ) + 0.06 * exp( - ring * ring ) ) ) );
		if ( a < ${MOON.size.toFixed(3)} ) {
			vec3 up = normalize( vec3( 0.0, 0.8607, - 0.5090 ) - moonAt.xyz * dot( vec3( 0.0, 0.8607, - 0.5090 ), moonAt.xyz ) ), side = cross( moonAt.xyz, up );
			vec2 p = vec2( dot( d, side ), dot( d, up ) ) / ${MOON.size.toFixed(3)};
			vec2 q = p + 0.025 * sin( p.yx * 19.0 + vec2( 1.0, 4.0 ) ), cell = floor( p * 3.7 ), pit = fract( p * 3.7 ) - 0.5;
			pit += 0.22 * sin( cell.yx * vec2( 12.7, 7.3 ) + cell * 3.1 );
			float deep = 1.0 - smoothstep( 0.0, 0.2, abs( length( pit ) - 0.2 ) );
			float ball = p.x * moonLook.x + sqrt( max( 0.0, 1.0 - dot( p, p ) ) ) * moonLook.y;
			float lit = smoothstep( - 0.06, 0.34, ball - 0.2 * deep * moonLook.x * pit.x / max( length( pit ), 0.05 ) );
			float seas = 1.0${SEAS.map(s=>' * moonSea( q, '+s.map(n3).join(', ')+' )').join('')};
			seas = 1.0 - seas;
			float young = ${CRATERS.map(s=>'exp( - dot( p - vec2( '+n3(s[0])+', '+n3(s[1])+' ), p - vec2( '+n3(s[0])+', '+n3(s[1])+' ) ) * '+(1/s[2]**2).toFixed(1)+' )').join(' + ')};
			vec3 face = ${'vec3( '+[16,8,0].map(s=>(((MOON.tone>>s)&255)/255).toFixed(3)).join(', ')+' )'} * ( 0.84 - 0.46 * seas + 0.18 * young - 0.04 * deep );
			float whole = moonAt.w * over * ( 1.0 - smoothstep( 0.93, 1.0, length( p ) ) );
			c += vec3( 0.014, 0.018, 0.026 ) * ( whole * ( 1.0 - 0.5 * seas ) );
			c = mix( c, face, whole * lit );
		}
	}
	return c;
}`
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
