// B1215: cascaded shadow maps. Pure rules for csm.js and the tests. The sun's own map (view.js, light-rules.js shadow)
// stays the near cascade, as sharp as before: 1536 px over 68 m round the player. Behind it one or two more maps of the
// same light reach out towards the fog (scene.fog.far, 365 m), so houses and trees far off cast their shadows too. Each
// is a square of fixed size (so turning never changes its texels and the shadows do not shimmer) set ahead of the
// camera along its view and snapped to its own texels (so moving does not make the edges crawl). A point takes the
// first map that holds it; over the last `band` of a map's width it blends into the next one, and the last one fades
// out, so no line shows where one ends.
import {shadow} from './light-rules.js'
import {off as beside} from './keep-rules.js'

// The share of a map's width over which it blends into the next (4 m of the near map, 24 m of the far one).
export const band=.06
// reach: half the square in metres, size: its texels, radius: the softening in texels (taps below), ahead: metres from the
// camera along its view to the square's middle, every: looked at every so many frames (phase spreads them), idle:
// drawn at least every so many frames when nothing has moved, least: the radius in metres from which a thing casts
// into it (smaller things keep the near map and their contact shadows; trees and others marked farShadow always).
export const near={reach:shadow.reach,size:shadow.size,radius:shadow.radius,ahead:0,every:1,phase:0,idle:1,least:0}
// B1982: calm: a map in which nothing that moves has moved since it was drawn (csm.js stirs) has its turn every so many frames only, as
// often as the near map's still things (keptBy): then only the leaves sway in it. step: metres its middle must have moved: the far map
// was drawn anew every fourth picture of a drive for a texel or two. Its edges fade over 24 m, the outer ones deep in the fog.
const mid={reach:64,size:1536,radius:1.8,ahead:52,every:2,phase:1,idle:2,least:2,calm:4}
const far={reach:200,size:1536,radius:1.5,ahead:170,every:4,phase:2,idle:32,least:4,step:8}
const farOnly={reach:190,size:1024,radius:1.4,ahead:160,every:4,phase:2,idle:32,least:4,step:8}
// B1805: from tier 2 the farthest map is kept in a cheap form. Without it a house's shadow came onto the road 33 m
// ahead and was full 3 m on: a step in front of a moving car. The cheap one is drawn only when its middle has moved
// `stride` metres (about once a second at 25 m/s; ahead less, so a turn of the view moves it less), when a tile has been
// built (csm.js), the sun has turned `turned` radians or `idle` frames have gone by. It holds only what stands still
// (houses, trees: a bus would leave its shadow behind), and is read with one sample instead of four (radius 0). As its
// square moves in strides, it fades by the distance from the camera instead (cheapFade, metres), within what the square
// holds before it is next drawn.
export const cheap={radius:0,ahead:80,every:4,phase:2,idle:600,stride:24,turned:.006,still:true}
export const cheapLeast=farOnly.least
export const cheapFade=[150,205]
// By the quality tier (quality.js, 0 the full picture): three maps, and from tier 1 two.
export const tiers=[[near,mid,far],[near,farOnly]]
export const cascadesFor=tier=>tiers[Math.min(tiers.length-1,Math.max(0,Math.trunc(tier)||0))]
// The maps are made once, for the tier the game starts on: another number of them would compile every material anew. A
// later, lower tier turns the middle ones off and keeps the near and the farthest (from tier 2 in its cheap form); a
// higher one keeps what there is. built: the specs made; returns the spec of each in use, or null.
export function plan(built,tier){
  const keep=cascadesFor(tier).length-1
  return built.map((s,i)=>i===0?s:i<built.length-keep?null:tier>=2?{...s,...cheap}:s)
}
// B2350: the maps of a card that has room to spare (quality.js roomy): twice as fine, their edges a quarter less soft.
export const finer=c=>({...c,size:c.size*2,radius:c.radius*1.5})
// Metres per texel.
export const texel=c=>2*c.reach/c.size

const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z
const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x})
const unit=a=>{const l=Math.hypot(a.x,a.y,a.z)||1;return {x:a.x/l,y:a.y/l,z:a.z/l}}
// The shadow camera's axes as three.js's lookAt makes them from the light to its target: z towards the light (way,
// the unit vector to the sun), x level, y up the map.
export function axes(way){
  const z=unit(way)
  let x=cross({x:0,y:1,z:0},z)
  if(Math.hypot(x.x,x.y,x.z)<1e-6)x={x:1,y:0,z:0} // the sun straight above (never in Estonia)
  x=unit(x)
  return {x,y:cross(z,x),z}
}
// The point moved across the light, never along it, to the nearest whole texel of a map step metres a texel.
export function snap(p,way,step){
  const {x,y,z}=axes(way),u=Math.round(dot(p,x)/step)*step,v=Math.round(dot(p,y)/step)*step,w=dot(p,z)
  return {x:x.x*u+y.x*v+z.x*w,y:x.y*u+y.y*v+z.y*w,z:x.z*u+y.z*v+z.z*w}
}
// The middle of a map: `ahead` metres along the camera's view, over the level ground at `ground` (the player's
// feet). Looking down it comes in under the camera; level it lies ahead. eye: the camera, look: its unit view.
export const centre=(eye,look,ahead,ground)=>({x:eye.x+look.x*ahead,y:ground,z:eye.z+look.z*ahead})
// The light's distance from the middle and its near and far planes, so everything the map's square holds is in its
// box: the ground across the square (reach × cot of the sun's height either way), what stands up to `lift` m above
// it (Oleviste, 124 m) towards the sun and down to `below` m under it. wayY: the sine of the sun's height.
export const lift=150,below=60
export function depth(reach,wayY){
  const s=Math.max(.2,Math.min(1,wayY)),across=reach*Math.sqrt(1-s*s)/s
  const distance=Math.ceil(across+lift/s+1)
  return {distance,near:1,far:Math.ceil(distance+across+below/s)}
}
// B1206: the near map's box by the sine of the light's height: how far the light stands from the player and its far
// plane. Up high 83 and 160 m as ever; as the light goes down what stands towards it casts from further off (at 11.5°
// a house 27 m high from 140 m), so the box grows with it, in steps of 8 m, as each step draws the kept map anew.
// bias: the same few centimetres of depth in every box.
export function sunBox(wayY){
  const more=8*Math.round(7*Math.max(0,Math.min(1,(.5-wayY)/.3)))
  return {distance:83+more,far:160+more,bias:-.02385/(159+more)}
}
// B1986: the near map's square is laid across the light, so along the light's way it holds far more ground than 34 m: 70 m
// either way with the sun 30° high, 140 with it at its lowest. A tree or a house whose shadow reaches that ground but
// that is not in the map itself leaves it lit, whatever the further maps know, and its shadow jumps in as one comes near.
// - Trees were left out past 48 m. nearBox() and shades() tell which of them can shade anything the map holds.
// - What stands beyond the light's near plane is cut off. Only things taller than the ground's depth in the box times
//   the sine of the sun's height can do so: where that is under `cut[0]` metres the further maps' shadow is taken too,
//   from cut[1] on the near map's alone (csmShadow below, missing() here). So a tree whose whole shadow falls where the
//   further maps have their full say need not be in the near one.
export const cut=[18,26]
// The near map's box, near enough to sunBox() for the shader: its depth in metres by the sine of the light's height.
export const boxSpan=wayY=>159+56*Math.max(0,Math.min(1,(.5-wayY)/.3))
// How much of the further maps' shadow is taken as well at `depth` metres from the light's near plane (0–1).
export const missing=(depth,wayY)=>1-smooth(cut[0],cut[1],depth*wayY)
// The box as shades() asks about it. at: the sun's target, way: the unit vector to the sun; distance, far: the light's to
// its target and its far plane; whole: no further maps to help out. mark: another number once it has turned, risen or
// grown so much that what was found before may no longer hold (last: the box before).
export function nearBox(at,way,distance,far,whole=false,last=null){
  const same=last&&last.far===far&&last.whole===whole&&Math.abs(at.y-last.level)<2&&way.x*last.z.x+way.y*last.z.y+way.z*last.z.z>Math.cos(.01)
  return same?last:{...axes(way),level:at.y,distance,far,whole,mark:(last?.mark||0)+1}
}
// Whether something standing at dx, dy, dz from the box's middle (its foot), h metres high and r round, can shade what the
// near map has to show. room: how far the middle may go before this is asked again.
// whole: as if there were no further maps (they do not hold the far cars and walkers).
export function shades(b,dx,dy,dz,h,r,room=4,whole=b.whole){
  const side=near.reach+r+room,{x,y,z}=b
  if(Math.abs(dx*x.x+dy*x.y+dz*x.z)>side)return false
  const up=dx*y.x+dy*y.y+dz*y.z
  if(up>side||up+h*y.y<-side)return false
  const foot=b.distance-(dx*z.x+dy*z.y+dz*z.z)
  if(foot-h*z.y-r-room>b.far||foot+r+room<0)return false
  // The tip of its shadow on level ground, as deep as any of it goes.
  return whole||(foot+h/z.y-h*z.y+r+room)*z.y>cut[0]
}
// The biases: the near map keeps its own (normalBias .025 m, bias -.00015 of 159 m of depth). The far ones, whose
// texels are many centimetres wide, lift the point mostly towards the light (`deep` texels) and only a little along
// its normal (`lean` texels): the city model's houses (citymodel.js) are double-sided with their normals inwards, and
// a normal bias pushed their sunny roofs into themselves (rings of shadow acne, the whole roof dark).
export const lean=.45,deep=2.5
export function biases(c,box){
  if(c===near)return {normalBias:.025,bias:-.00015}
  const t=texel(c)
  return {normalBias:+(lean*t).toFixed(4),bias:-deep*t/(box.far-box.near)}
}
// Whether a map is drawn anew in frame number `frame`. last: {at, way, frame} as it was drawn, now: {at, way} as it
// would be. At once when it has not been drawn yet or its middle has jumped more than a tenth of its reach (a
// teleport, the free camera); else only on its turn (every), and then when its snapped middle has moved, the sun has
// turned more than `turned` radians or `idle` frames have gone by (what moves in it: buses, new tiles). A map with a
// `stride` waits until its middle has moved so far, or `mark` (the tiles built, csm.js) has changed.
export const turned=.002
export function due(c,frame,last,now){
  if(!last)return true
  const a=last.at,b=now.at,far=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)
  if(far>Math.max(c.reach*.1,(c.stride||0)*1.5))return true
  if(c.every>1&&(frame+c.phase)%c.every!==0)return false
  if(c.calm&&now.stirred===false&&(frame+c.phase)%c.calm!==0)return false
  if(c.stride?far>=c.stride||last.mark!==now.mark:c.step?far>=c.step||last.mark!==now.mark:far>0)return true
  if(dot(last.way,now.way)<Math.cos(c.turned??turned))return true
  return frame-last.frame>=(c.idle??c.every)
}
// B1982: whether something that moves by itself (a bus, a crane), of those that cast into the map, stands elsewhere than when the map was
// drawn, or has come since. where: what noted() left then; all: [{o, moves, radius}], csm.js collect()'s: what is new in the city is
// there within `gather` frames, as ever.
const turnedOf=e=>e[0]+3*e[2]+5*e[5],inReach=(spec,at,e,radius)=>Math.hypot(e[12]-at.x,e[14]-at.z)<spec.reach*2+radius
export function stirs(where,spec,at,all){
  for(const {o,moves,radius} of all){
    if(!moves||radius<spec.least)continue
    const e=o.matrixWorld.elements,q=where.get(o)
    if(!q){if(inReach(spec,at,e,radius))return true;continue}
    if(Math.abs(q.x-e[12])+Math.abs(q.y-e[13])+Math.abs(q.z-e[14])>.05||Math.abs(q.t-turnedOf(e))>.01)return true
  }
  return false
}
export function noted(where,spec,at,all){
  where.clear()
  for(const {o,moves,radius} of all)if(moves&&radius>=spec.least){const e=o.matrixWorld.elements;if(inReach(spec,at,e,radius))where.set(o,{x:e[12],y:e[13],z:e[14],t:turnedOf(e)})}
}
// What casts into a map that is not the near one: what is marked farShadow (true or false), else a single mesh
// (not instanced: those are the crowds of small props, cars and facade details of a whole tile) at least `least`
// metres round.
export const caster=({flag,instanced,radius},least)=>flag===true||flag!==false&&!instanced&&radius>=least
// The list of such things is gathered again every so many frames (and checked as still shown each time it is used).
export const gather=20
// B1705: the near map is drawn each frame from a list of what can cast into it, not by walking the whole scene (csm.js).
// What stands still (its matrix and its parents' frozen, freeze.js) is gathered into the list every `every` frames
// from a box `margin` m larger on every side than the map's; it is gathered at once when the map has moved, turned or
// changed so much since that the larger box may no longer hold it (moved()). What moves (a group whose own matrix is
// composed each frame: the player, cars, walkers, animals, debris) is looked at every frame where it is now: a ball
// round its origin, as large as the farthest part of it ever seen (`least` m at the least) and `slack` m more for
// swinging limbs; one with nothing seen to draw yet (an actor whose limbs unseen.js has put away) is measured as soon
// as it has something, and each is measured again every `again` gatherings (or when what it draws is swapped). A moving group reaching more than `big` m is not
// one ball: each of its children is looked at so. The fallback, the whole scene as before: localStorage nearShadow
// 'scene' (or ?nearshadow=scene).
export const nearList={every:30,margin:16,least:3,slack:2,big:48,again:8}
// How far any point of the map's box may have moved since it was gathered: its middle (the light's target) and its
// depth along the light shift it, a turn of the light swings it round the middle, the farthest corner the most.
// last, now: {at, way (unit, to the sun), distance (light to target), reach (half the square), near, far}.
// B1982: last.onward: the way the map was about to go when it was gathered (keep-rules.js ahead): the larger box holds all along it.
export function moved(last,now){
  const a=last.at,b=now.at
  const shift=beside(last.onward,b.x-a.x,b.y-a.y,b.z-a.z)+Math.abs(now.distance-last.distance)
  const turn=Math.acos(Math.max(-1,Math.min(1,dot(last.way,now.way))))
  const corner=Math.hypot(now.reach,now.reach,Math.max(now.distance-now.near,now.far-now.distance))
  return shift+turn*corner
}
// Whether the list of what stands still is gathered anew in frame number `frame`: at first, on its turn, when the box
// changed its size or depth, or when it may have moved out of the larger box it was gathered from.
export function regather(rule,frame,last,now){
  if(!last)return true
  if(frame-last.frame>=rule.every||frame<last.frame)return true
  if(last.reach!==now.reach||last.near!==now.near||last.far!==now.far)return true
  return moved(last,now)>=rule.margin
}
// The ball a moving group is looked at with: the farthest part of it seen so far (metres from its origin; Infinity
// when that cannot be known, such as a crowd drawn as instances, which three.js culls by itself). A group with nothing
// seen to draw yet is always handed to three.js.
export const ball=(rule,seen)=>seen<0||!(seen>=0)?Infinity:Math.max(rule.least,seen)+rule.slack
// A moving group is split into its children when it reaches further than `big` and does not draw itself.
export const split=(rule,seen,draws)=>!draws&&seen>rule.big
// The fallback to the whole scene.
export const fullScene=(stored,search)=>stored==='scene'||/[?&]nearshadow=scene\b/.test(search||'')
// A map that is off: every point maps outside it, so the shader passes over it (row-major, for Matrix4.set).
export const off=[0,0,0,-1,0,0,0,-1,0,0,0,-1,0,0,0,1]

// The shader, as the JavaScript below. smoothstep as GLSL's.
export const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
// How far inside a map's square a point is, in shares of its width (0 at the edge, .5 in the middle), or -1 when
// outside it or outside its depth. p: the point in the map's coordinates (0–1).
export const edge=p=>p.z>1||p.z<0?-1:Math.min(p.x,1-p.x,p.y,1-p.y)
// The weight of each map at a point, from the edges in order: each takes what the nearer ones left, as much as it
// holds the point; what no map takes is lit. The weights and the lit share add up to 1.
export function weights(edges){
  let left=1
  const out=edges.map(e=>{
    if(left<=0||e<=0)return 0
    const k=smooth(0,band,e),w=left*k
    left*=1-k
    return w
  })
  return {weights:out,lit:left}
}
// The GLSL: csmShadow() for the sun, appended to three.js's shadowmap_pars_fragment (four maps at most). three.js works
// out a point's place in every map for each vertex and carries it to the pixels; with one more map that alone cost the
// 780M 0.2 ms a frame (B1805, its samples 0.02). Only the near map's is carried now (patchVertexPars, patchVertex): the
// others' are worked out here, for the pixels the near map does not hold.
const leanMost=.0006,LEAN=(leanMost*near.size).toFixed(3)
export const pars=`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	#if NUM_DIR_LIGHT_SHADOWS > 1
	uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	// B1215: the cascades of the sun's shadow (shadow-rules.js): each map takes what the nearer ones left, as much as it
	// holds the point; over the last ${band} of its width it gives way to the next one; what no map holds is lit.
	float csmEdge( vec4 c ) {
		vec3 p = c.xyz / c.w;
		if ( p.z > 1.0 || p.z < 0.0 ) return - 1.0;
		return min( min( p.x, 1.0 - p.x ), min( p.y, 1.0 - p.y ) );
	}
	// at, face: the point and its normal as the camera sees them. facing: the sun's height over the surface as three.js
	// reckons it; one turned from the sun gets no sunlight whatever the maps say, so none is read for it.
	float csmShadow( vec3 at, vec3 face, float facing ) {
		#if defined( SHADOWMAP_TYPE_PCF )
		// The slope of the surface's depth over the near map (before any branch, as derivatives must be).
		vec3 csmDx = dFdx( vDirectionalShadowCoord[ 0 ].xyz ), csmDy = dFdy( vDirectionalShadowCoord[ 0 ].xyz );
		float csmDet = csmDx.x * csmDy.y - csmDx.y * csmDy.x;
		csmLean = abs( csmDet ) < 1e-14 ? vec2( 0.0 ) : clamp( vec2( csmDy.y * csmDx.z - csmDx.y * csmDy.z, csmDx.x * csmDy.z - csmDy.x * csmDx.z ) / csmDet, - ${LEAN}, ${LEAN} );
		#endif
		if ( facing <= 0.0 ) return 1.0;
		DirectionalLightShadow csmS = directionalLightShadows[ 0 ];
		vec4 csmC = vDirectionalShadowCoord[ 0 ];
		float lit = 0.0, left = 1.0, csmE = csmEdge( csmC ), csmK, csmHold = 0.0, csmNear = 1.0, csmMiss = 0.0;
		if ( csmE > 0.0 ) {
			csmHold = smoothstep( 0.0, ${band.toFixed(3)}, csmE );
			csmNear = getShadow( directionalShadowMap[ 0 ], csmS.shadowMapSize, csmS.shadowIntensity, csmS.shadowBias, csmS.shadowRadius, csmC );
		}
		#if NUM_DIR_LIGHT_SHADOWS > 1
		// B1986: towards a low sun what casts here may stand beyond the near map's box (cut above): the further maps' too.
		if ( csmE > 0.0 ) {
			float csmUp = dot( directionalLights[ 0 ].direction, viewMatrix[ 1 ].xyz );
			csmMiss = 1.0 - smoothstep( ${cut.map(v=>v.toFixed(1)).join(', ')}, csmC.z / csmC.w * csmUp * ( 159.0 + 56.0 * clamp( ( 0.5 - csmUp ) / 0.3, 0.0, 1.0 ) ) );
		}
		if ( csmHold >= 1.0 && ( csmMiss <= 0.0 || csmNear <= 0.0 ) ) return csmNear;
		vec3 csmP = cameraPosition + at * mat3( viewMatrix ), csmN = face * mat3( viewMatrix );
		#if defined( SHADOWMAP_TYPE_PCF )
		csmLean = vec2( 0.0 ); // the further maps have their own biases
		#endif
		#endif
${[1,2,3].map(i=>`		#if NUM_DIR_LIGHT_SHADOWS > ${i}
		csmS = directionalLightShadows[ ${i} ];
		csmC = directionalShadowMatrix[ ${i} ] * vec4( csmP + csmN * csmS.shadowNormalBias, 1.0 );
		csmE = csmEdge( csmC );
		if ( left > 0.0 && csmE > 0.0 ) {
			#if defined( SHADOWMAP_TYPE_PCF )
			// The cheap map of the lower tiers (radius 0): one sample, faded by the distance from the camera.
			if ( csmS.shadowRadius == 0.0 ) {
				csmK = 1.0 - smoothstep( ${cheapFade.map(v=>v.toFixed(1)).join(', ')}, length( at ) );
				if ( csmK > 0.0 ) lit += left * csmK * mix( 1.0, texture( directionalShadowMap[ ${i} ], csmC.xyz / csmC.w + vec3( 0.0, 0.0, csmS.shadowBias ) ), csmS.shadowIntensity );
			} else
			#endif
			{
				csmK = smoothstep( 0.0, ${band.toFixed(3)}, csmE );
				lit += left * csmK * getShadow( directionalShadowMap[ ${i} ], csmS.shadowMapSize, csmS.shadowIntensity, csmS.shadowBias, csmS.shadowRadius, csmC );
			}
			left *= 1.0 - csmK;
		}
		#endif`).join('\n')}
		lit += left;
		return mix( lit, min( csmNear, mix( 1.0, lit, csmMiss ) ), csmHold );
	}
#endif
`
// B1318: the soft edge of a shadow. three.js reads five samples on a disc turned by a noise of its own at every pixel:
// close by, where a texel (4.4 cm) covers many pixels, that shows as dots along every edge. Here every pixel reads the
// same few places, each a sample the graphics card blends from four texels, weighted so that they make up an even tent
// over the texels (Castaño 2013): nine samples over five texels each way for the near map (as wide as the disc was, 2.2),
// four over three for the further ones (1.4-1.8). No noise, so nothing for the TAA to smooth and nothing to see without it.
export const wide=2
// Along one axis, at `f` (0-1) from the texel the point lies in: [the sample's place in texels, its share] for each.
export const taps=(radius,f)=>radius>=wide
  ?[[(3-2*f)/(4-3*f)-2,(4-3*f)/12],[(3+f)/7,7/12],[f/(1+3*f)+2,(1+3*f)/12]]
  :[[(2-f)/(3-2*f)-1,(3-2*f)/4],[f/(1+2*f)+1,(1+2*f)/4]]
// Each sample is compared at the depth the surface itself has there (csmLean, its depth's slope over the map, at most
// `leanMost` of the box a texel): a roof or a bonnet tilted from a low sun shaded itself in stripes otherwise.
const read=(x,y)=>`csmTap( shadowMap, at, vec2( ${x}, ${y} ) * texel, shadowCoord )`
const soft=`vec2 texel = 1.0 / shadowMapSize, at = floor( shadowCoord.xy * shadowMapSize + 0.5 ), f = shadowCoord.xy * shadowMapSize + 0.5 - at;
				at = ( at - 0.5 ) * texel;
				if ( shadowRadius >= ${wide.toFixed(1)} ) {
					vec2 w0 = 4.0 - 3.0 * f, w2 = 1.0 + 3.0 * f, p0 = ( 3.0 - 2.0 * f ) / w0 - 2.0, p1 = ( 3.0 + f ) / 7.0, p2 = f / w2 + 2.0;
					shadow = ( w0.y * ( w0.x * ${read('p0.x','p0.y')} + 7.0 * ${read('p1.x','p0.y')} + w2.x * ${read('p2.x','p0.y')} )
						+ 7.0 * ( w0.x * ${read('p0.x','p1.y')} + 7.0 * ${read('p1.x','p1.y')} + w2.x * ${read('p2.x','p1.y')} )
						+ w2.y * ( w0.x * ${read('p0.x','p2.y')} + 7.0 * ${read('p1.x','p2.y')} + w2.x * ${read('p2.x','p2.y')} ) ) / 144.0;
				} else {
					vec2 w0 = 3.0 - 2.0 * f, w1 = 1.0 + 2.0 * f, p0 = ( 2.0 - f ) / w0 - 1.0, p1 = f / w1 + 1.0;
					shadow = ( w0.y * ( w0.x * ${read('p0.x','p0.y')} + w1.x * ${read('p1.x','p0.y')} )
						+ w1.y * ( w0.x * ${read('p0.x','p1.y')} + w1.x * ${read('p1.x','p1.y')} ) ) / 16.0;
				}
			`
// The five samples of three.js's own getShadow (the sun's; its lamps' are another function) replaced by those.
export function patchSoft(chunk){
  if(chunk.includes('vec2 w0'))return chunk
  const from=chunk.indexOf('float getShadow( sampler2DShadow'),a=chunk.indexOf('vec2 texelSize',from),b=chunk.indexOf(') * 0.2;',a)
  if(from<0||a<0||b<0)throw Error('B1318: three.js getShadow not found')
  return chunk.slice(0,from)+`vec2 csmLean = vec2( 0.0 );
		float csmTap( sampler2DShadow map, vec2 at, vec2 by, vec4 c ) { return texture( map, vec3( at + by, c.z + dot( csmLean, at + by - c.xy ) ) ); }
		`+chunk.slice(from,a)+soft+chunk.slice(b+8).trimStart()
}
// Only the near map's place is carried from the vertices. (three.js's ShadowMaterial would want them all; it is not used.)
const carried='vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ]',one='vDirectionalShadowCoord[ 1 ]'
const swap=(chunk,a,b)=>{
  if(chunk.includes(b))return chunk
  if(!chunk.includes(a))throw Error('B1805: three.js shadow chunk changed: '+a)
  return chunk.replace(a,()=>b)
}
// B1674: the same under WebGPU, whose lighting is three.js's nodes and not these chunks (own/shadows.js): one text, with
// a function of its own for each map, as WGSL hands no depth texture round the way GLSL does. csmSet: a map's normal bias, bias,
// radius and strength. specs: the cascades in use, the near one first.
export function nodeGlsl(specs){
  let s=pars
  const put=(from,to,some=true)=>{if(some&&!s.includes(from))throw new Error('csm: '+from);s=s.replaceAll(from,to)}
  put('uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];','')
  put('directionalShadowMatrix[','csmMatrix[');put('vDirectionalShadowCoord[ 0 ]','csmAt')
  put('DirectionalLightShadow csmS','vec4 csmS');put('directionalLightShadows[','csmSet[')
  put('dot( directionalLights[ 0 ].direction, viewMatrix[ 1 ].xyz )','csmWay.y')
  for(let i=0;i<4;i++){
    put(`getShadow( directionalShadowMap[ ${i} ], csmS.shadowMapSize, csmS.shadowIntensity, csmS.shadowBias, csmS.shadowRadius, csmC )`,`csmShade${i}( csmC )`)
    put(`texture( directionalShadowMap[ ${i} ], csmC.xyz / csmC.w + vec3( 0.0, 0.0, csmS.shadowBias ) )`,`textureLod( csmMap${i}, csmC.xyz / csmC.w + vec3( 0.0, 0.0, csmS.y ), 0.0 )`,i>0)
  }
  put('csmS.shadowNormalBias','csmS.x');put('csmS.shadowRadius','csmS.z');put('csmS.shadowIntensity','csmS.w')
  const maps=specs.map(({size},i)=>`uniform sampler2DShadow csmMap${i};
float csmTap${i}( vec2 at, vec2 by, vec4 c ) { return textureLod( csmMap${i}, vec3( at + by, c.z + dot( csmLean, at + by - c.xy ) ), 0.0 ); }
float csmShade${i}( vec4 c ) {
	vec4 own = csmSet[ ${i} ], shadowCoord = vec4( c.xyz / c.w, 1.0 );
	shadowCoord.z += own.y;
	float shadow = 1.0, shadowRadius = own.z;
	vec2 shadowMapSize = vec2( ${size.toFixed(1)} );
	if ( shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0 && shadowCoord.z <= 1.0 ) {
		${soft.replaceAll('csmTap( shadowMap, ',`csmTap${i}( `)}
	}
	return mix( 1.0, shadow, own.w );
}`).join('\n')
  return `uniform mat4 csmMatrix[ ${specs.length} ];
uniform vec4 csmSet[ ${specs.length} ];
uniform vec3 csmWay;
vec2 csmLean = vec2( 0.0 );
vec4 csmAt = vec4( 0.0 );
float csmLit = 1.0;
${maps}
${s}
void main() {
	csmAt = csmMatrix[ 0 ] * vec4( cameraPosition + ( vec4( geometryPosition + geometryNormal * csmSet[ 0 ].x, 0.0 ) * viewMatrix ).xyz, 1.0 );
	csmLit = csmShadow( geometryPosition, geometryNormal, dot( geometryNormal, ( viewMatrix * vec4( csmWay, 0.0 ) ).xyz ) );
}`
}
export const patchPars=chunk=>chunk.includes('csmShadow')?chunk:patchSoft(swap(chunk,carried,one))+pars
export const patchVertexPars=chunk=>swap(chunk,carried,one)
const each=`			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;`
export const patchVertex=chunk=>swap(chunk,each,`			#if UNROLLED_LOOP_INDEX == 0
${each}
			#endif`)
// three.js's directional light loop: the first light (the sun) takes its shadow from csmShadow(); the cascades after
// it, black lights that only carry the maps, are passed over (no light, no samples). Throws if three.js changed.
const loop='for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {'
const call='getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )'
export function patchLights(chunk){
  if(chunk.includes('csmShadow'))return chunk
  const a=chunk.indexOf(loop),b=chunk.indexOf(call,a),c=chunk.indexOf('RE_Direct(',b),d=chunk.indexOf('\n',c)
  if(a<0||b<0||c<0||d<0)throw Error('B1215: three.js directional light loop not found')
  const open='\n\t\t#if ( UNROLLED_LOOP_INDEX == 0 ) || ! defined( USE_SHADOWMAP ) || ( UNROLLED_LOOP_INDEX >= NUM_DIR_LIGHT_SHADOWS )'
  return chunk.slice(0,a+loop.length)+open+chunk.slice(a+loop.length,b)+'csmShadow( geometryPosition, geometryNormal, dot( geometryNormal, directLight.direction ) )'+chunk.slice(b+call.length,d)+'\n\t\t#endif'+chunk.slice(d)
}

// B1837: what stands still in the near map is kept: drawn into it every `every` frames, or once the player
// has gone `stride` metres (or the sun has turned), and copied under what moves in each frame (csm.js), so a car's or a
// walker's shadow is of this very frame. The map stays where it was drawn meanwhile (it reaches 34 m).
// B1982: the two best tiers too, drawn anew twice as often: trees sway there.
const kept={every:8,stride:2.5},fine={every:4,stride:2}
export const keptBy=[fine,fine,kept,kept,kept]
const byTier=(list,tier)=>list[Math.max(0,Math.min(list.length-1,Math.trunc(tier)||0))]
export const keptFor=tier=>byTier(keptBy,tier)
// B1982: at 200 km/h `stride` is gone in two pictures, and all that stands was drawn anew in every other one. There the map is drawn as far
// ahead of the player as he comes until its next turn (LEAD m at the most: it reaches 34), so it need not follow him before that, and what lies before
// him is in it for no less far than ever. step: metres a picture (keep-rules.js). null: slower than that.
export const LEAD=8
export function lead(k,step){
  const d=k?Math.sqrt(step.x*step.x+step.z*step.z)*k.every:0
  if(!(d>k?.stride))return null
  const long=Math.min(LEAD,d),s=k.every*long/d
  return {x:step.x*s,z:step.z*s,long}
}
// B1982: whether what moves keeps the shadow of the last frame in this one (csm.js; not when the kept part is due).
export const rests=(tier,frame)=>tier>=3&&frame%2===1
// B1982: when only its time has come it waits for its beat: the further maps are drawn in the frames between (mid in the odd ones, far
// in the 2nd of 4), and all three in one frame made every fourth picture the longest: 88, 21, 45, 21 things, now 45, 64, 45, 21.
const beat=4
// last, now: {at, way}, last with its frame. Whether the still things are drawn again. more: how far ahead it was drawn (lead).
export function renew(k,frame,last,now,more=0){
  if(!last||frame<last.frame||frame-last.frame>=k.every&&(frame%beat===0||frame-last.frame>=k.every+beat-1))return true
  const a=last.at,b=now.at
  return Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)>k.stride+more||dot(last.way,now.way)<Math.cos(turned*2)
}
// Whether the walls' parts (facade-kits.js: sills, balconies, cornices), and the far cars' stand-ins (none nearer than
// 50 m, their shadow under them a contact shadow), cast into the near map.
export const kitsCast=tier=>tier<3
export const farCarsCast=tier=>tier<2
// B1982: whether a far map waits a picture, another map being drawn in this one (taken): WAITS of them at the most, and never one that has not been drawn yet.
// part.owed counts them; whoever draws it sets it to 0.
export const WAITS=2
export const waitsTurn=(part,taken)=>!!(part.on&&part.last&&taken)&&(part.owed=(part.owed||0)+1)<=WAITS
