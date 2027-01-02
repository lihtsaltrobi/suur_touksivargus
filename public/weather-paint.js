// B2432: how the sky's things are drawn: the stars, the clouds, the rain and the snow. Their shaders in one place, with no page, so that the tests
// translate them for our own renderer too. What they are fed: stars.js, clouds.js, rain.js.
import {T} from './art.js'
import {period} from './clouds-rules.js'
import {skyShader} from './sky-rules.js'
import {ROOMS,EASE,FLAKE,BELOW,SPAN,SNOW} from './rain-rules.js'
import {cells} from './roof-rules.js'

// B1541: the sky's colours this picture (sky-rules.js), shared by the dome and the clouds.
export const skyUniforms={skyZenith:{value:new T.Color()},skyMid:{value:new T.Color()},skyHorizon:{value:new T.Color()},skyGlow:{value:new T.Color()},skySun:{value:new T.Vector4(0,1,0,0)}}

// ---- The stars (stars-rules.js).
export const starUniforms={starX:{value:new T.Vector3()},starY:{value:new T.Vector3()},starZ:{value:new T.Vector3()},starMoon:{value:new T.Vector4(0,-1,0,0)},starLook:{value:new T.Vector4()},starPixel:{value:new T.Vector2()}}
export const starMaterial=new T.ShaderMaterial({uniforms:starUniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false,
  // spark: the corner, the size in radians, the light; starLook: how much shows, the lamps' wash, the time
  vertexShader:`attribute vec4 spark;
attribute float tint;
uniform vec3 starX;
uniform vec3 starY;
uniform vec3 starZ;
uniform vec4 starMoon;
uniform vec4 starLook;
uniform vec2 starPixel;
varying vec2 vStarAt;
varying vec3 vStarColor;
void main() {
	vec3 d = vec3( dot( starX, position ), dot( starY, position ), dot( starZ, position ) );
	float wash = starLook.y, high = clamp( d.y, 0.0, 1.0 );
	float light = clamp( ( spark.w - 0.8 * wash * ( 1.15 - 0.5 * high ) ) * ( 1.0 + 0.5 * wash ), 0.0, 1.0 ) * smoothstep( 0.03, 0.34, d.y );
	// The air trembles more the lower one looks.
	light *= 1.0 - ( 0.1 + 0.3 * ( 1.0 - high ) ) * ( 0.5 + 0.5 * sin( starLook.z * ( 2.0 + 3.0 * fract( position.x * 91.7 ) ) + position.y * 417.0 ) );
	light *= starLook.x * step( starMoon.w, distance( d, starMoon.xyz ) );
	vec4 at = projectionMatrix * vec4( ( viewMatrix * vec4( d, 0.0 ) ).xyz, 1.0 );
	// Never smaller than a pixel: then it is as much fainter.
	float size = spark.z * projectionMatrix[1][1], least = 1.3 * starPixel.y, drawn = max( size, least );
	light *= mix( 1.0, size / drawn, 0.6 );
	vStarAt = spark.xy;
	vStarColor = light * mix( vec3( 0.95, 0.97, 1.0 ), tint > 0.0 ? vec3( 1.0, 0.74, 0.5 ) : vec3( 0.66, 0.8, 1.0 ), abs( tint ) );
	at.xy += light > 0.004 ? spark.xy * vec2( drawn * starPixel.x / starPixel.y, drawn ) * at.w : vec2( 0.0 );
	gl_Position = vec4( at.xy, at.w, at.w );
}`,
  fragmentShader:`varying vec2 vStarAt;
varying vec3 vStarColor;
void main() {
	float r = min( 1.0, dot( vStarAt, vStarAt ) );
	gl_FragColor = vec4( vStarColor * ( 1.0 - r ) * ( 1.0 - r ), 1.0 );
	#include <colorspace_fragment>
}`})

// ---- The clouds (clouds-rules.js; its sums again here): balls with flat undersides, put together in the vertex shader round the mesh's own place, which is
// under the eye: small numbers, exact anywhere on the map. Their colours: sky-rules.js cloudsAt.
export const cloudUniforms={cloudTop:{value:new T.Color()},cloudSide:{value:new T.Color()},cloudUnder:{value:new T.Color()},cloudRim:{value:new T.Color()},cloudLight:{value:new T.Vector4(0,1,0,0)},
  // cloudGrow: cover, full, wide, tall; cloudGone: how far they have gone from the eye's place (x, z), the time
  cloudGrow:{value:new T.Vector4(.42,.85,1,1)},cloudGone:{value:new T.Vector3()},
  // cloudFlash: the lightning in them: where from the eye's place (x, z), how far it reaches, how bright
  cloudFlash:{value:new T.Vector4(0,0,300,0)}}
const P=period.toFixed(1),END=period/2
export const cloudMaterial=new T.ShaderMaterial({uniforms:{...skyUniforms,...cloudUniforms},fog:false,toneMapped:false,
  // puff: its place from the cloud's middle and its radius; middle: the cloud's place, the height of its underside, its rank; heap: the puff's height, its seed
  vertexShader:`attribute vec4 puff;
attribute vec4 middle;
attribute vec2 heap;
uniform vec4 cloudGrow;
uniform vec3 cloudGone;
varying vec3 vCloudAt;
varying vec3 vCloudWay;
varying vec3 vCloudRound;
void main() {
	vec2 at = mod( middle.xy + cloudGone.xy + ${END.toFixed(1)}, ${P} ) - ${END.toFixed(1)};
	float grown = cloudGrow.y * smoothstep( 0.0, 0.4, cloudGrow.x - 0.84 * middle.w ) * ( 1.0 - smoothstep( ${(END*.84).toFixed(1)}, ${(END*.985).toFixed(1)}, length( at ) ) );
	// Each ball breathes a little, in its own time.
	vec3 size = vec3( puff.w * cloudGrow.z, heap.x * cloudGrow.w, puff.w * cloudGrow.z ) * grown * ( 1.0 + 0.07 * sin( cloudGone.z * 0.17 + heap.y * 40.0 ) );
	vec3 ball = vec3( position.x, position.y * ( position.y < 0.0 ? 0.22 : 1.0 ), position.z );
	vCloudAt = vec3( at.x, middle.z, at.y ) + puff.xyz * vec3( cloudGrow.z, cloudGrow.w, cloudGrow.z ) * grown + ball * size;
	vCloudRound = ball / max( size, vec3( 0.01 ) );
	vCloudWay = vCloudAt + ( modelMatrix[3].xyz - cameraPosition );
	gl_Position = projectionMatrix * modelViewMatrix * vec4( vCloudAt, 1.0 );
}`,
  fragmentShader:`${skyShader}
uniform vec3 cloudTop;
uniform vec3 cloudSide;
uniform vec3 cloudUnder;
uniform vec3 cloudRim;
uniform vec4 cloudLight;
uniform vec4 cloudFlash;
varying vec3 vCloudAt;
varying vec3 vCloudWay;
varying vec3 vCloudRound;
void main() {
	// Half the flat facet, half the round ball: soft, and still the game's own shapes.
	vec3 facet = normalize( cross( dFdx( vCloudAt ), dFdy( vCloudAt ) ) );
	vec3 n = normalize( facet + normalize( vCloudRound ) * 1.3 );
	vec3 color = mix( cloudSide, cloudTop, smoothstep( -0.1, 0.7, n.y ) );
	color = mix( color, cloudUnder, smoothstep( -0.05, -0.6, n.y ) );
	// B1257: a side turned from the light (the sun's or the moon's way, cloudLight) goes a soft blue-grey, the one towards
	// it stays bright, and the thin edge of a cloud before the sun or the moon shines.
	float face = dot( n, cloudLight.xyz );
	color *= 1.0 - cloudLight.w * vec3( 1.0, 0.8, 0.45 ) * ( 1.0 - smoothstep( -0.55, 0.6, face ) );
	color += cloudRim * max( face, 0.0 ) * ( 1.0 - max( n.y, 0.0 ) );
	vec3 eye = normalize( vCloudWay );
	float before = max( dot( eye, cloudLight.xyz ), 0.0 ), thin = 1.0 - abs( dot( n, eye ) );
	color += cloudRim * before * before * before * before * ( 2.2 * thin * thin + 0.6 );
	// Lit from inside: brightest where one looks into the thick of it, its edges stay dark against that.
	vec2 off = ( vCloudAt.xz - cloudFlash.xy ) / cloudFlash.z;
	color += vec3( 0.78, 0.84, 1.0 ) * ( cloudFlash.w * exp( - dot( off, off ) ) * ( 0.25 + 0.95 * ( 1.0 - thin ) * ( 1.0 - thin ) ) );
	color = mix( color, skyAt( vCloudWay ), smoothstep( ${(END*.47).toFixed(1)}, ${(END*.93).toFixed(1)}, length( vCloudAt.xz ) ) );
	gl_FragColor = vec4( color, 1.0 );
	#include <colorspace_fragment>
}`})

// ---- The rain and the snow (rain-rules.js placeOf, the same sum). The mesh stands at the eye, so its numbers are small anywhere on the map.
const pick=(k,of=ROOMS)=>'( drop.z < 0.5 ? '+of[0][k].toFixed(4)+' : drop.z < 1.5 ? '+of[1][k].toFixed(4)+' : '+of[2][k].toFixed(4)+' )'
export const LAMPS=6,BEAMS=3
const v4s=n=>({value:Array.from({length:n},()=>new T.Vector4())})
// What lights the drops: the sky (rainLight), the lamps near by (rainLamps: from the eye, and how bright) and the headlights (rainBeams, rainWays).
export const dropLight={rainLight:{value:new T.Vector3(1,1,1)},rainLamps:v4s(LAMPS),rainBeams:v4s(BEAMS),rainWays:v4s(BEAMS)}
const lightGlsl=`uniform vec3 rainLight;
uniform vec4 rainLamps[ ${LAMPS} ];
uniform vec4 rainBeams[ ${BEAMS} ];
uniform vec4 rainWays[ ${BEAMS} ];
vec3 dropLit( vec3 at ) {
	vec3 lit = rainLight;
	for ( int i = 0; i < ${LAMPS}; i ++ ) {
		vec3 to = at - rainLamps[ i ].xyz;
		float far = dot( to, to );
		lit += vec3( 1.0, 0.78, 0.5 ) * ( rainLamps[ i ].w * smoothstep( 0.6, - 0.8, to.y ) / ( 0.7 + 0.16 * far ) * ( 1.0 - smoothstep( 90.0, 200.0, far ) ) );
	}
	for ( int i = 0; i < ${BEAMS}; i ++ ) {
		vec3 to = at - rainBeams[ i ].xyz;
		float far = length( to );
		lit += vec3( 1.0, 0.94, 0.8 ) * ( rainBeams[ i ].w * smoothstep( 0.8, 0.97, dot( to, rainWays[ i ].xyz ) / max( far, 0.01 ) ) * ( 1.0 - smoothstep( 8.0, 30.0, far ) ) / ( 0.6 + 0.08 * far ) );
	}
	return lit;
}`
export const roofsSeen=new T.DataTexture(new Float32Array(cells*cells).fill(-1e4),cells,cells,T.RedFormat,T.FloatType)
Object.assign(roofsSeen,{magFilter:T.NearestFilter,minFilter:T.NearestFilter,generateMipmaps:false,needsUpdate:true})
export const rainUniforms={...dropLight,
  // rainEye: the eye's place in SPAN and the metres fallen; rainLean: to the side for each metre down (x, z), how much falls, 1 for snow
  rainEye:{value:new T.Vector4()},rainLean:{value:new T.Vector4()},
  // rainStreak: how far a drop goes, seen from the eye, while the eye holds on to it; rainLook: how strong, the radians of a pixel, the time, metres round the eye with none (a cab)
  rainStreak:{value:new T.Vector3(0,-.6,0)},rainLook:{value:new T.Vector4()},
  // rainRoofs: the tops of what stands round the eye (roof-rules.js), their heights; rainGrid: from its corner to the eye (x, z), its width, the eye's height
  rainRoofs:{value:roofsSeen},rainGrid:{value:new T.Vector4(0,0,1,0)}}
// What falls leaves a mark in the alpha of the city's picture, as the names do (prims-art.js words): the temporal anti-aliasing (taa.js) gives
// a new picture a tenth of the say, and a drop is never twice in one place, so of each only a tenth was seen. falls: whether any does.
export const falls={value:0}
// How much the whole picture changes its brightness from one to the next, in a flash of lightning (thunder.js); the TAA's too.
export const jump={value:0}
const marked={blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor}
export const rainMaterial=new T.ShaderMaterial({uniforms:rainUniforms,transparent:true,...marked,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide,
  // position: its place in its room; drop: the corner (x, y), the room, its rank
  vertexShader:`attribute vec4 drop;
uniform vec4 rainEye;
uniform vec4 rainLean;
uniform vec3 rainStreak;
uniform vec4 rainLook;
uniform sampler2D rainRoofs;
uniform vec4 rainGrid;
${lightGlsl}
varying vec3 vDrop;
varying vec3 vDropLight;
void main() {
	float snow = rainLean.w, L = mix( ${pick('side')}, ${pick('side',SNOW)}, snow ), H = mix( ${pick('high')}, ${pick('high',SNOW)}, snow );
	float q = position.y - ( rainEye.w + rainEye.y ) / H, n = floor( q ), up = ( q - n - ${BELOW.toFixed(2)} ) * H;
	vec2 flat2 = ( fract( fract( position.xz + n * vec2( 0.618034, 0.381966 ) ) - rainEye.xz / L ) - 0.5 ) * L - rainLean.xy * up;
	// A flake sways and turns on its way down.
	float own = position.x * 61.0 + position.z * 37.0;
	flat2 += snow * 0.3 * vec2( sin( rainLook.z * 1.3 + own ) + 0.5 * sin( rainLook.z * 2.9 + own * 1.7 ), cos( rainLook.z * 1.1 + own * 1.3 ) );
	// Eddies that carry the flakes of a place along together, stronger as it blows: waves that fit SPAN, or they would jump where it repeats.
	vec2 eddy = ( flat2 + rainEye.xz ) * ${(Math.PI*2*3/SPAN).toFixed(5)};
	flat2 += snow * min( 1.2, 1.6 * length( rainLean.xy ) ) * vec2( sin( eddy.y + rainLook.z * 0.9 + up * 0.5 ), cos( eddy.x - rainLook.z * 1.2 + up * 0.4 ) );
	vec3 at = vec3( flat2.x, up, flat2.y );
	vec2 cell = ( flat2 + rainGrid.xy ) / rainGrid.z;
	float top = cell.x > 0.0 && cell.y > 0.0 && cell.x < 1.0 && cell.y < 1.0 ? textureLod( rainRoofs, cell, 0.0 ).r - rainGrid.w : - 10000.0;
	float far = length( at ), out2 = length( flat2 );
	float here = smoothstep( drop.w, drop.w + ${EASE.toFixed(3)}, rainLean.z ) * step( top, up + 0.5 * rainStreak.y * ( 1.0 - snow ) ) * step( rainLook.w, out2 );
	// In its room only: near the edge of it it fades, and so it does before the eye.
	here *= ( 1.0 - smoothstep( 0.38 * L, 0.5 * L, out2 ) ) * smoothstep( 0.9, 2.4, far );
	// A flake is drawn out only where it flies fast past the eye: in a storm or from a car.
	vec3 streak = rainStreak * mix( ${pick('long')}, 0.5 * smoothstep( 0.22, 0.6, length( rainStreak ) ), snow );
	float long2 = max( length( streak ), 0.0001 ), wide = mix( ${pick('wide')}, mix( ${FLAKE[0].toFixed(3)}, ${FLAKE[1].toFixed(3)}, fract( own ) * fract( own ) ), snow );
	// Never thinner than a pixel: then it is as much fainter.
	float drawn = max( wide, far * rainLook.y * mix( 0.8, 0.9, snow ) );
	vec3 along = rainStreak / max( length( rainStreak ), 0.0001 ), side = cross( along, at );
	side /= max( length( side ), 0.0001 );
	here *= mix( sqrt( wide / drawn ) * ${pick('light')}, min( 1.0, 0.35 + wide / drawn ), snow );
	vDrop = vec3( drop.xy, here * rainLook.x );
	vDropLight = dropLit( at );
	if ( here <= 0.003 ) drawn = 0.0;
	if ( snow > 0.5 ) {
		// It turns as it falls and shows itself now broad, now half from the side.
		vec3 over = cross( at, side ) / max( far, 0.001 );
		float turn = own + rainLook.z * ( 0.6 + 1.6 * fract( own * 1.7 ) ), c = cos( turn ), s = sin( turn ), broad = 0.55 + 0.45 * abs( cos( rainLook.z * ( 0.9 + fract( own * 2.3 ) ) + own * 3.0 ) );
		vec2 q = drop.xy * vec2( broad, 1.0 ) * drawn;
		at += side * ( q.x * c - q.y * s ) + over * ( q.x * s + q.y * c ) + along * ( ( q.x * s + q.y * c < 0.0 ? - 0.5 : 0.5 ) * length( streak ) * step( 0.00001, drawn ) );
	} else at += side * ( drop.x * drawn ) + along * ( drop.y * step( 0.00001, drawn ) * 0.5 * long2 );
	gl_Position = projectionMatrix * modelViewMatrix * vec4( at, 1.0 );
}`,
  fragmentShader:`uniform vec4 rainLean;
varying vec3 vDrop;
varying vec3 vDropLight;
void main() {
	float x = 1.0 - vDrop.x * vDrop.x, y = 1.0 - vDrop.y * vDrop.y;
	// A streak is clearest at its foot; a flake is round and soft.
	float shape = mix( x * min( 1.0, 1.8 * y ) * ( 0.75 + 0.25 * vDrop.y ), 1.0 - smoothstep( 0.25, 1.0, dot( vDrop.xy, vDrop.xy ) ), rainLean.w );
	gl_FragColor = vec4( vDropLight * mix( vec3( 0.7, 0.77, 0.84 ), vec3( 0.93, 0.95, 1.0 ), rainLean.w ), min( 0.75, shape * vDrop.z ) );
	#include <colorspace_fragment>
}`})

// ---- The drips from the eaves (rain-rules.js edges): a drop that gathers, falls and breaks.
export const dripUniforms={...dropLight,dripLook:{value:new T.Vector4()}} // how much they drip, the radians of a pixel, the time, how strong
export const dripMaterial=new T.ShaderMaterial({uniforms:dripUniforms,transparent:true,...marked,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide,
  // position: the edge, from the mesh's place; drip: the corner, how deep it falls, its seed
  vertexShader:`attribute vec4 drip;
uniform vec4 dripLook;
${lightGlsl}
varying vec3 vDrop;
varying vec3 vDropLight;
void main() {
	float deep = drip.z, seed = drip.w, falls = sqrt( deep / 4.9 ), turn = falls + 0.25 + ( 0.3 + 1.4 * fract( seed * 7.3 ) ) / max( dripLook.x, 0.25 );
	float t = fract( dripLook.z / turn + seed * 13.7 ) * turn, gone = min( t, falls ), after = clamp( ( t - falls ) / 0.25, 0.0, 1.0 );
	vec3 at = position - vec3( 0.0, 4.9 * gone * gone, 0.0 ), eye = at + modelMatrix[3].xyz - cameraPosition;
	float far = length( eye ), least = far * dripLook.y * 0.8, here = step( seed, dripLook.x ) * ( 1.0 - after ) * step( t, falls + 0.25 );
	vec3 side = normalize( vec3( - eye.z, 0.0, eye.x ) + vec3( 0.0001, 0.0, 0.0 ) );
	float wide = max( 0.014, least );
	vec3 move = side * ( drip.x * wide ) + vec3( 0.0, drip.y * ( 0.014 + 0.018 * 9.8 * gone ), 0.0 );
	// Broken on the ground: a low crown that widens.
	if ( t > falls ) move = side * ( drip.x * ( 0.03 + 0.11 * after ) ) + vec3( 0.0, ( drip.y * 0.5 + 0.5 ) * 0.07 * after * ( 2.0 - after ), 0.0 );
	vDrop = vec3( drip.xy, here * dripLook.w * min( 1.0, 0.45 + 0.012 / least ) * ( 1.0 - smoothstep( 15.0, 22.0, far ) ) );
	vDropLight = dropLit( eye );
	gl_Position = projectionMatrix * modelViewMatrix * vec4( at + move * step( 0.003, vDrop.z ), 1.0 );
}`,
  fragmentShader:`varying vec3 vDrop;
varying vec3 vDropLight;
void main() {
	gl_FragColor = vec4( vDropLight * vec3( 1.0, 1.06, 1.12 ), min( 0.75, 1.3 * ( 1.0 - vDrop.x * vDrop.x ) * ( 1.0 - vDrop.y * vDrop.y ) * vDrop.z ) );
	#include <colorspace_fragment>
}`})

// ---- The snow drifting low over the road (snow-drift-rules.js band): soft streaks that run along a strip of ground.
export const driftUniforms={...dropLight,driftLook:{value:new T.Vector4(0,3.4,6,32)}} // the time, a wisp's seconds, metres a second, how far they are seen
export const driftMaterial=new T.ShaderMaterial({uniforms:driftUniforms,transparent:true,...marked,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide,
  // strip: the share along it, the side, when it began, its seed; live: how strong
  vertexShader:`attribute vec4 strip;
attribute float live;
uniform vec4 driftLook;
${lightGlsl}
varying vec4 vDrift;
varying vec3 vDropLight;
void main() {
	float since = mod( driftLook.x - strip.z + 3600.0, 3600.0 ), t = clamp( since / driftLook.y, 0.0, 1.0 );
	vec3 eye = position + modelMatrix[3].xyz - cameraPosition;
	vDrift = vec4( strip.xy, t, live * ( 1.0 - smoothstep( 0.6 * driftLook.w, 0.95 * driftLook.w, length( eye.xz ) ) ) );
	vDropLight = dropLit( eye );
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
	if ( live <= 0.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
	vDrift.y += 8.0 * floor( strip.w );
}`,
  fragmentShader:`uniform vec4 driftLook;
varying vec4 vDrift;
varying vec3 vDropLight;
float grain( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	vec4 h = fract( sin( vec4( dot( i, vec2( 12.7, 31.1 ) ), dot( i + vec2( 1.0, 0.0 ), vec2( 12.7, 31.1 ) ), dot( i + vec2( 0.0, 1.0 ), vec2( 12.7, 31.1 ) ), dot( i + 1.0, vec2( 12.7, 31.1 ) ) ) ) * 437.58 );
	return mix( mix( h.x, h.y, f.x ), mix( h.z, h.w, f.x ), f.y );
}
void main() {
	float across = mod( vDrift.y + 4.0, 8.0 ) - 4.0, t = vDrift.z, a = vDrift.x - ( - 0.3 + 1.6 * t );
	// It snakes: its middle sways along the strip.
	float middle = across + 0.35 * sin( vDrift.x * 5.0 + vDrift.y * 0.7 - across * 0.7 + t * 4.0 );
	float body = smoothstep( - 0.34, - 0.02, a ) * ( 1.0 - smoothstep( 0.0, 0.26, a ) ) * smoothstep( 0.0, 0.12, vDrift.x ) * ( 1.0 - smoothstep( 0.8, 1.0, vDrift.x ) );
	float run = vDrift.x * 10.0 - t * driftLook.y * driftLook.z;
	float streaks = grain( vec2( run * 0.8, vDrift.y * 3.5 ) ) * 0.6 + grain( vec2( run * 2.1, vDrift.y * 8.0 ) ) * 0.4;
	float alpha = body * max( 0.0, 1.0 - middle * middle ) * smoothstep( 0.25, 0.8, streaks ) * vDrift.w * ( 1.0 - smoothstep( 0.8, 1.0, abs( across ) ) );
	if ( alpha < 0.004 ) discard;
	gl_FragColor = vec4( vDropLight * vec3( 0.93, 0.95, 1.0 ), min( 0.6, 0.7 * alpha ) );
	#include <colorspace_fragment>
}`})

// ---- The lightning (thunder-rules.js boltOf): each piece a band turned to the eye, a white core in a blue glow.
export const boltUniforms={boltLight:{value:0}}
export const boltMaterial=new T.ShaderMaterial({uniforms:boltUniforms,transparent:true,...marked,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide,
  // way: along the piece; edge: the side, how thick
  vertexShader:`uniform float boltLight;
attribute vec3 way;
attribute vec2 edge;
varying vec2 vBolt;
void main() {
	vec3 eye = position + modelMatrix[3].xyz - cameraPosition, side = cross( way, eye );
	// As wide as is seen from afar.
	float wide = boltLight <= 0.0 ? 0.0 : ( 1.1 + 0.0065 * length( eye ) ) * ( 0.35 + 0.65 * edge.y );
	side *= edge.x * wide / max( length( side ), 0.0001 );
	vBolt = edge;
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position + side, 1.0 );
	gl_Position.z = min( gl_Position.z, gl_Position.w * 0.9999 ); // (it may strike beyond the farthest thing drawn)
}`,
  fragmentShader:`uniform float boltLight;
varying vec2 vBolt;
void main() {
	float a = abs( vBolt.x ), core = 1.0 - smoothstep( 0.16, 0.3, a ), glow = ( 1.0 - a ) * ( 1.0 - a ) * 0.5;
	gl_FragColor = vec4( mix( vec3( 0.62, 0.72, 1.0 ), vec3( 1.0 ), core ), min( 0.75, max( core, glow ) * ( 0.3 + 0.7 * vBolt.y ) * boltLight ) );
	#include <colorspace_fragment>
}`})
