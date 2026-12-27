// B1220, B1251: what the light behind a thing does. Pure, for back-light.js, the materials and the tests. When the sun (or,
// weakly, the moon) stands behind what one looks at:
//  - B1220 the rim: people, animals and cars get a thin bright edge on the side towards it (backRim, 0..1 a pixel);
//  - B1251 the glow: leaves, the awnings' and flags' cloth and the animals' ears let some of it through (backThin, 0..1).
// Both are the sun's own light (its colour and strength this frame, so clouds, dusk and night dim them) times its
// shadow. The surface towards the eye lies in its own shadow then, so the shadow is asked for a few metres nearer the
// sun, past the thing itself: a house, another tree or a bus in between still puts the light out, and no line stays
// round a person in the shade. One more read of a shadow map and one of the clouds' map, only on pixels with a rim or a
// thin leaf and with the light behind them. A material says so with BACK_LIT and the two numbers before the lights.
import {overcastAt} from './sky-rules.js'
import {fixed4} from './round.js' // B1982
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)}

// rim, thin: their strength against the sun's light; tight, paint: the power by which the rim falls off from the very edge,
// on a car's paint more, or a whole roof seen flat shines; lift: metres towards the sun the shadow is asked for, past a
// person or a car and past a tree's crown.
export const BACK={rim:.32,thin:.085,tight:2.2,paint:2.8,lift:[3,4.5]}
// Light through a leaf takes the yellow-green of the leaf, through cloth a warm shade of its own colour.
export const LEAF=[1.18,1.02,.65],CLOTH=[1.1,1,.82],EAR=[1.35,.8,.62]
// The strengths by the light's height (the sine), the tier (off from 3) and in a minigame: the rim and the glow are the
// low sun's; high up it lies on the shoulders and the tops of the crowns anyway. moon: its light is a cool, weak rim.
// cloud: the forecast's. Under an overcast sky the light comes from all round and nothing stands against it.
export function backAt({up=1,moon=false,tier=0,room=false,cloud=0}={}){
  if(room||tier>=3)return {rim:0,thin:0}
  const low=1-smooth((up-.35)/.45),clear=(1-overcastAt(cloud))**2
  return {rim:fixed4(BACK.rim*(.3+.7*low)*(moon?.8:1)*clear),thin:fixed4(BACK.thin*(.45+.55*low)*(moon?.4:1)*clear)}
}
// The shares a pixel takes, as the shader has them. nv: the normal and the way to the eye, nl: and to the light, vl: the
// way to the eye and to the light (-1: the light straight behind).
// Where a crown turns away from the eye it is thin and glows more than in its middle.
export const rimAt=(nv,nl,vl,power=BACK.tight)=>(1-clamp(nv))**power*smooth((nl+.55)/.65)*smooth((-vl+.1)/.7)
export const thinAt=(nl,vl,nv=.5)=>(.65+.7*(1-clamp(nv))**2)*smooth((.25-nl)/.7)*(.12+.88*smooth((-vl-.1)/.9))

// x: the rim's strength, y: the glow's, z: 1 / the near shadow map's depth in metres, w: 1 while there is any.
export const backLight={value:{x:0,y:0,z:0,w:0}}
const F=v=>Number.isInteger(v)?v+'.0':String(v),v3=a=>`vec3( ${a.map(F).join(', ')} )`
// After the shadows' functions (csm.js csmEdge): how much of the sun gets to a point `lift` metres towards it. at: from
// the camera, in its axes. The near map, whose light is parallel, needs only a nearer depth; past it the farthest map.
export const pars=`
#if defined( BACK_LIT ) && NUM_DIR_LIGHTS > 0
	uniform vec4 backLight;
	float backSun( vec3 at, float lift ) {
		vec3 world = cameraPosition + at * mat3( viewMatrix );
		float lit = 1.0 - cloudShade.z * texture2D( cloudMap, ( world.xz + cloudShade.xy ) * cloudShade.w ).r;
		#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS > 0
		vec4 c = vDirectionalShadowCoord[ 0 ];
		if ( csmEdge( c ) > 0.0 ) return lit * texture( directionalShadowMap[ 0 ], vec3( c.xy / c.w, max( 0.0, c.z / c.w - lift * backLight.z ) ) );
		#if NUM_DIR_LIGHT_SHADOWS > 1
		#define BACK_FAR ( NUM_DIR_LIGHT_SHADOWS - 1 )
		c = directionalShadowMatrix[ BACK_FAR ] * vec4( world + directionalLights[ 0 ].direction * mat3( viewMatrix ) * lift, 1.0 );
		if ( csmEdge( c ) > 0.0 ) return lit * texture( directionalShadowMap[ BACK_FAR ], c.xyz / c.w );
		#endif
		#endif
		return lit;
	}
#endif
`
// At the end of the lights: into the diffuse light, so the fog and the occlusion lie over it as over the rest.
export const light=`
#if defined( BACK_LIT ) && NUM_DIR_LIGHTS > 0
	if ( backLight.w > 0.0 && backRim + backThin > 0.0 ) {
		vec3 backWay = directionalLights[ 0 ].direction;
		float backTo = dot( geometryViewDir, backWay ), backFace = dot( geometryNormal, backWay );
		float backTurn = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) );
		float backEdge = backRim * backLight.x * pow( backTurn, backTight ) * smoothstep( -0.55, 0.1, backFace ) * smoothstep( -0.1, 0.6, - backTo );
		float backThrough = backThin * backLight.y * ( 0.65 + 0.7 * backTurn * backTurn ) * ( 1.0 - smoothstep( -0.45, 0.25, backFace ) ) * ( 0.12 + 0.88 * smoothstep( 0.1, 1.0, - backTo ) );
		if ( backEdge + backThrough > 0.002 ) {
			vec3 backOwn = directionalLights[ 0 ].color * backSun( geometryPosition, backThin > 0.0 ? ${F(BACK.lift[1])} : ${F(BACK.lift[0])} ) * ( 1.0 - roomIn );
			reflectedLight.directDiffuse += backOwn * ( backEdge * mix( vec3( 1.0 ), diffuseColor.rgb, 0.5 ) + backThrough * diffuseColor.rgb * backTint );
		}
	}
#endif
`
export const patchPars=chunk=>chunk.includes('float backSun(')?chunk:chunk+pars
export const patchLights=chunk=>chunk.includes('backThrough')?chunk:chunk+light
// What a material's own patch says: the define at the head of its fragment shader, and the numbers after its surface is known.
export const head='#define BACK_LIT\n'
export const surface=({rim='0.0',thin='0.0',tight=F(BACK.tight),tint=v3(CLOTH)}={})=>`
float backRim = ${rim}, backThin = ${thin}, backTight = ${tight};
vec3 backTint = ${tint};
`
export const tint=v3
const at='#include <emissivemap_fragment>'
export function backLit(s,numbers){
  if(!s.fragmentShader.includes(at))throw Error('back-light: no '+at)
  s.uniforms.backLight=backLight
  s.fragmentShader=head+s.fragmentShader.replace(at,at+surface(numbers))
}
// A material that is thin all over: cloth, a loose leaf.
export function thinAll(material,thin,colour=CLOTH){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey.call(material)
  material.onBeforeCompile=function(s,r){before.call(this,s,r);backLit(s,{thin:F(thin),tint:v3(colour)})}
  material.customProgramCacheKey=()=>'b1251'+thin+colour+key
  return material
}
