// B1573: the daylight's balance. Pure, for main.js, view.js and the tests. The view is tone mapped with a highlight
// roll-off: colours below 0.76 keep their value and hue and only the bright end is compressed towards white (the
// shoulder of Khronos PBR Neutral, three.js NeutralToneMapping, without its toe, which took up to 0.04 off every dark
// colour and darkened the night and the shade). So the cartoon colours stay as they were while white walls, trucks
// and snow in full sun no longer burn out, and that headroom lets the sun be a stronger key and the sky a weaker fill.
import {fixed4} from './round.js' // B1982
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)}
// B1982: no list for the three colours: it is asked in every picture.
const part=(a,b,s,t)=>{const u=a>>s&255;return Math.round(u+((b>>s&255)-u)*t)}
const mix=(a,b,t)=>part(a,b,16,t)<<16|part(a,b,8,t)<<8|part(a,b,0,t)
// The tone mapping (a three.js constant's name), its shader (main.js puts it in three.js's CustomToneMapping) and the
// exposure by day: the mid-tones a little brighter, as the rolled-off highlights take some of the light away. The
// night and the rooms keep 1, where the roll-off changes nothing below the bright end.
export const tone={mapping:'CustomToneMapping',exposure:1.1,start:.76,desaturation:.15}
export const exposureAt=(day,room=false)=>room?1:fixed4(1+(tone.exposure-1)*clamp(day))
export const rolloff=`vec3 CustomToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < ${tone.start.toFixed(2)} ) return color;
	float d = 1. - ${tone.start.toFixed(2)};
	float newPeak = 1. - d * d / ( peak + d - ${tone.start.toFixed(2)} );
	color *= newPeak / peak;
	float g = 1. - 1. / ( ${tone.desaturation.toFixed(2)} * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}`
// The same in JavaScript, for the tests: linear [r,g,b] in, linear out.
export function roll(rgb,exposure=1){
  const c=rgb.map(v=>v*exposure),peak=Math.max(...c),{start,desaturation}=tone
  if(peak<start)return c
  const d=1-start,top=1-d*d/(peak+d-start),g=1-1/(desaturation*(peak-top)+1)
  return c.map(v=>v*top/peak*(1-g)+top*g)
}
// day 0–1 (clock.js daylightAt): the sun as a share of its old strength (sunPower), the sky's fill of its old one.
// By night both stay as they were: the moon and the town's glow are the night's light.
export const key=day=>1+.35*clamp(day)
export const fill=day=>1-.4*clamp(day)
// B1206: a low sun reaches the level ground at a flat angle. As the eye opens to an evening, the sun is given a part of
// that back below about 45° (up: the sine of its height), so the evening is golden and not dull.
export const evening=up=>1+.4*smooth((.72-up)/.42)
// B1716: how far into the real night it is (0-1): none until the sun is on the horizon (daylight 1/2: 21:00, 05:00),
// so the dusk and the dawn keep their light, all of it once the daylight is gone (22:00-04:00).
export const deep=day=>smooth((.5-clamp(day))*2)
// B1716: what is left of the moon and of the sky's fill in the deep night, so the unlit ground goes near-black blue
// and the lamps carry the picture (docs/art-direction.md). The fill at .46 left lawn, kerb and asphalt one black where
// no lamp stands; the pools multiply what is there, so their contrast does not depend on it.
export const NIGHT={moon:.5,fill:.72}
export const moonlight=day=>1-(1-NIGHT.moon)*deep(day)
export const nightFill=day=>1-(1-NIGHT.fill)*deep(day)
// B1206: about sunset the low sun reaches only the upper walls and the streets lie in the houses' shade, but the whole
// sky is still bright and lights them. The eye has opened to it, so the sky's fill gets this much more as the sun
// sinks: from 19:10, all of it about 20:30, most of it still at 21:00, gone by 22:15, when the night's own light is all there is. The same
// in the morning, mirrored about 13:00. It also covers the moment at 21:45 and 04:15 when neither sun nor moon shines.
export const DUSK={fill:1,from:370,full:445,fade:445,gone:555}
export function afterglow(minutes){
  const away=Math.abs((((minutes-780)%1440)+2160)%1440-720)
  return fixed4(smooth((away-DUSK.from)/(DUSK.full-DUSK.from))*(1-smooth((away-DUSK.fade)/(DUSK.gone-DUSK.fade))))
}
// How golden the sun is (0–1) by the city clock: white about noon (11:30–14:30), golden from mid-afternoon to the
// evening (full at 19:30) and the same in the morning; never at night, where it is the moon.
export function golden(minutes,day=1){
  const m=((minutes%1440)+1440)%1440,away=Math.abs(m-780)
  return fixed4(smooth((away-90)/300)*clamp(day))
}
export const noonSun=0xfff0db,lowSun=0xffc98c
// The sun's colour before the dawn and dusk tint (view.js twilightSun) and the winter's cold (weather.js).
export const sunColor=(minutes,day=1)=>mix(noonSun,lowSun,golden(minutes,day))
// The fog by day: the hazy blue of the sky dome's horizon, so far houses and hills fade into the sky behind them.
export const dayFog=0xcadde8
// Shadows: a softer edge than before (radius 1.65) at the same map.
export const shadow={size:1536,reach:34,radius:2.2}
