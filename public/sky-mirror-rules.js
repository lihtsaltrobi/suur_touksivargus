// B1674: what the city mirrors, under WebGPU. Pure, for skylight.js, webgpu-patch.js and the tests.
//
// WebGL gets its map of the sky from three.js's PMREMGenerator: the sky drawn on a cube, then blurred step by step, some
// twenty passes. Here the sky is a formula anyway (skylight-rules.js envShader, room-mirror-rules.js roomShader), so one pass
// writes the whole map: for each of its texels it looks at the formula itself, in as many directions as the roughness kept
// there wants. The map is laid out as three.js's (faces of 64 px, then smaller and rougher), the sky's half on the left and a
// room's on the right, and read with the same text, so both renderers mirror alike. And there is one kind of light, not two: every
// tier has the map, a change of tier builds no program anew.
import {wallGlsl} from './wall-light-rules.js'
export const MAP={face:64,wide:336,high:256} // of one half
// How wide each of its nine levels looks round (the GGX alpha): what three.js's blurring of blurred pictures comes to in the end.
export const LOBES=(()=>{
  const last=8,out=[0];let sum=0
  for(let i=1;i<=last;i++){const a=i/last,b=(i-1)/last,r=Math.sqrt(a*a-b*b)*1.25*a;sum+=r**4;out.push(+Math.sqrt(sum).toFixed(5))}
  return out
})()
// The level (0: the sharpest) and the direction that the texel at x, y (its middle, from the lower left) keeps; null: nothing there.
export function texel(x,y){
  const size=y<128?64:y<192?32:16;if(y>=224)return null
  const k=size===16?Math.floor(x/48):0
  x-=k*48;y-=4*(64-size)
  const col=Math.floor(x/size),row=Math.floor(y/size);if(col>2)return null
  const u=2*(x-col*size-1)/(size-2)-1,v=2*(y-row*size-1)/(size-2)-1,s=row?-1:1
  const d=col===0?[s,v,s*u]:col===1?[-u,s,-s*v]:[-s*u,v,s],l=Math.hypot(...d)
  return {level:size===64?0:size===32?1:2+k,way:d.map(q=>q/l)}
}
const f=v=>{const s=String(v);return /[.e]/.test(s)?s:s+'.'}
const chain=LOBES.slice(1,-1).reduceRight((s,a,i)=>`level < ${i+1}.5 ? ${f(a)} : ${s}`,f(LOBES.at(-1)))
// text: the shader of what is seen (a main() that takes vWay and leaves gl_FragColor). looks: directions per texel.
// The map's first row is the picture's top: WebGPU reads it that way up.
export function bakeShader(text,looks){
  const head=text.replace(/varying vec3 vWay;\n?/,''),main=/void main\(\) \{\s*vec3 d = normalize\( vWay \)/,end=/gl_FragColor = vec4\( c, 1\.0 \);\s*\}\s*$/
  if(!main.test(head)||!end.test(head))throw new Error('sky-mirror: the shader of the sky or the room changed')
  return `varying vec2 vAt;
${head.replace(main,'vec3 seen( vec3 way ) {\n\tvec3 d = normalize( way )').replace(end,'return c;\n}')}
void main() {
	float px = vAt.x * ${f(MAP.wide)}, py = ( 1.0 - vAt.y ) * ${f(MAP.high)};
	float size = py < 128.0 ? 64.0 : py < 192.0 ? 32.0 : 16.0, k = size < 20.0 ? floor( px / 48.0 ) : 0.0;
	float level = size > 40.0 ? 0.0 : size > 20.0 ? 1.0 : 2.0 + k;
	px -= k * 48.0;
	py -= 4.0 * ( 64.0 - size );
	float col = floor( px / size ), row = floor( py / size ), s = row > 0.5 ? -1.0 : 1.0;
	vec3 c = vec3( 0.0 );
	if ( col < 2.5 && row < 1.5 ) {
		float u = 2.0 * ( px - col * size - 1.0 ) / ( size - 2.0 ) - 1.0, v = 2.0 * ( py - row * size - 1.0 ) / ( size - 2.0 ) - 1.0;
		vec3 n = normalize( col < 0.5 ? vec3( s, v, s * u ) : col < 1.5 ? vec3( - u, s, - s * v ) : vec3( - s * u, v, s ) );
		if ( level < 0.5 ) c = seen( n );
		else {
			float a = ${chain}, sum = 0.0;
			vec3 tx = normalize( cross( abs( n.y ) < 0.9 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ), n ) ), ty = cross( n, tx );
			for ( int i = 0; i < ${looks}; i ++ ) {
				float x = ( float( i ) + 0.5 ) / ${f(looks)}, turn = float( i ) * 2.39996323, up = sqrt( ( 1.0 - x ) / ( 1.0 + ( a * a - 1.0 ) * x ) ), side = sqrt( max( 0.0, 1.0 - up * up ) );
				vec3 h = tx * ( cos( turn ) * side ) + ty * ( sin( turn ) * side ) + n * up, l = h * ( 2.0 * up ) - n;
				float w = dot( n, l );
				if ( w > 0.0 ) { c += seen( l ) * w; sum += w; }
			}
			c /= max( sum, 0.0001 );
		}
	}
	gl_FragColor = vec4( c, 1.0 );
}`
}
export const bakeVertex='varying vec2 vAt;\nvoid main() {\n\tvAt = uv;\n\tgl_Position = vec4( position.xy, 0.0, 1.0 );\n}'

// The sky's part of the text that webgpu-patch.js sets after the lights (near-light-rules.js nearGlsl): three.js's own chunk as
// skylight-rules.js and near-light-rules.js left it for WebGL (chunks: T.ShaderChunk), with plain names for its struct.
// skyLit: the fill from the sky (nine harmonics) on this surface; radiance: what it mirrors.
const HEAD=`uniform vec3 skyFill[9];
#ifndef NO_WALL_LIGHT
uniform sampler2D wallLight;
uniform vec4 wallAt;
uniform vec3 wallSun;
#endif
vec3 skyLit = vec3( 0.0 );
#ifdef STANDARD
#define USE_ENVMAP
#define RE_IndirectSpecular
#define ENVMAP_TYPE_CUBE_UV
uniform sampler2D envMap;
uniform float envMapIntensity;
vec3 radiance = vec3( 0.0 );
#endif
`
const LOOK=`#ifdef STANDARD
vec3 getIBLRadiance( vec3 viewDir, vec3 normal, float roughness ) {
	float r2 = roughness * roughness;
	vec3 way = normalize( mix( reflect( - viewDir, normal ), normal, r2 * r2 ) );
	return textureCubeUV( envMap, ( vec4( way, 0.0 ) * viewMatrix ).xyz, roughness ).rgb * envMapIntensity;
}
#endif
`
const FILL=`{
	vec3 q = nearNormal;
	skyLit = max( vec3( 0.0 ), skyFill[ 0 ] * 0.886227 + skyFill[ 1 ] * 1.023328 * q.y + skyFill[ 2 ] * 1.023328 * q.z + skyFill[ 3 ] * 1.023328 * q.x + skyFill[ 4 ] * 0.858086 * q.x * q.y
		+ skyFill[ 5 ] * 0.858086 * q.y * q.z + skyFill[ 6 ] * ( 0.743125 * q.z * q.z - 0.247708 ) + skyFill[ 7 ] * 0.858086 * q.x * q.z + skyFill[ 8 ] * 0.429043 * ( q.x * q.x - q.y * q.y ) );
#ifndef NO_WALL_LIGHT
	vec3 wallP = cameraPosition + nearAt;
${wallGlsl('wallP','q','skyLit')}#endif
}
`
export function skyGlsl(near,chunks,city){
  const put=(s,from,to)=>{if(!s.includes(from))throw new Error('sky-mirror: '+from);return s.replaceAll(from,to)}
  let maps=chunks.lights_fragment_maps
  maps=put(maps,'material.specularColor = material.specularColorBlended','nearSpecular')
  maps=put(maps,'material.specularColorBlended','nearSpecular')
  maps=put(maps,'material.roughness','nearRough')
  const at=near.lastIndexOf('}'),main=near.indexOf('void main(){')
  if(main<0)throw new Error('sky-mirror: the lamps\' text changed')
  // The numbers of the map stand in the text itself: the translation does not look for a define within a define.
  const look=chunks.cube_uv_reflection_fragment.replaceAll('highp ','').replaceAll('CUBEUV_TEXEL_WIDTH',f(1/MAP.wide)).replaceAll('CUBEUV_TEXEL_HEIGHT',f(1/MAP.high)).replaceAll('CUBEUV_MAX_MIP','6.0')
  return HEAD+look+'\n'+LOOK+city.replace('float cityGlass = 0.0;','').replace('#ifdef USE_ENVMAP','#if defined( STANDARD ) && defined( CITY )')+near.slice(0,at)+'\n'+FILL+maps+'\n}'
}
// What a material's own patch says of its mirror: which parts it wants, and the names it keeps for them.
export const asks=text=>({...(/#define SKY_ENV_WET/.test(text)?{SKY_ENV_WET:''}:{}),...(/#define SKY_ENV_PAINT/.test(text)?{SKY_ENV_PAINT:''}:{}),...(/#define CITY_MIRROR/.test(text)?{CITY:''}:{})})
export const own={skyEnvWet:'float',skyEnvCalm:'float',wetStreet:'vec4',skyEnvPaint:'float',cityGlass:'float'}
