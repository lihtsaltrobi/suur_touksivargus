// B1225: the lamps of everything that drives. Pure rules and places for lamps.js, so node tests check them.
// front and rear: [x, y, z] of the lamp on the right side of a body that faces -z; x 0 is a single lamp.
import {table} from './car-types.js'
import {carSpots,faceFor,sourcesOf} from './car-lamps-rules.js'
import {beamPatch,BEAMS} from './light-kit-rules.js' // B2410
export const spots={
  ...table(c=>c.lamps),...carSpots,PatrolVan:carSpots.Van, // B2410: the cars, where the glass of their models is (car-lamps-rules.js); car-types.js for one not yet measured
  Truck:{front:[.93,.84,-4.09],rear:[1.03,.86,4.12]},
  Rig:{front:[.93,.9,-3.03],rear:[.95,.86,3.04]},
  Timber:{front:[.93,.9,-4.63],rear:[1.02,.86,4.62]},
  BinLorry:{front:[.93,.84,-4.09],rear:[1.03,.72,4.42]}, // B2107
  FireEngine:{front:[.93,.84,-4.09],rear:[1.03,.86,3.7]}, // B1820: for its glass and lenses
  Dozer:{front:[.74,1.62,-1.22],rear:[.45,2.71,1.44]}, // B1820
  Tank:{front:[1.05,1.25,-3.45],rear:[1.2,1.3,3.45]}, // B1572
  Tractor:{front:[.17,1.13,-2.03],rear:[.9,1.34,1.76]}, // B1563, B1820
  Moto:{front:[0,1.012,-.82],rear:[0,.831,.86]},
  Sidecar:{front:[.42,.88,-.73],rear:[.42,.62,.97]}, // B2276: the bike's on the left, the boat's own on the right
  // A bicycle has lamps, a one-wheeled board light bars; dark: a skateboard has none.
  Bike:{front:[0,.9,-.5],rear:[0,.72,.77]},
  Cargo:{front:[0,.62,-.9],rear:[0,.72,1.19]},
  Quad:{front:[.16,.7,-.95],rear:[.2,.7,.97]},
  Solo:{front:[0,.19,-.47],rear:[0,.19,.47]},
  Skate:{front:[0,.13,-.42],rear:[0,.13,.42],dark:true},
  Bolt:{front:[0,1.373,-.53],rear:[0,.3,.76]},
  Kick:{front:[0,1.075,-.44],rear:[0,.2,.58]}, // B1822: a courier's own
  // Buses, trams and the coach, whose ends are separate sections.
  Bus:{front:[1.07,.73,-5.83],rear:[1.15,.8,5.96]},Troll:{front:[1.07,.73,-5.83],rear:[1.15,.8,5.96]}, // B2443
  bus:{front:[1.07,.73,-5.83],rear:[1.15,.8,5.96]},long:{front:[1.07,.73,-4.23],rear:[1.15,.8,4.36]}, // B2410: on the glass of their models (tests/lamp-lens.test.mjs)
  tram:{front:[.85,.85,-4.62],rear:[.89,.95,4.6]},old:{front:[.745,.83,-4.41],rear:[.69,1.04,4.45]},
  coach:{front:[.8,.855,.1],rear:[1.1,1.4,-.15]}, // from its ends: 6.8 m before and behind its middle (lamps.js half)
  flirt:{front:[.86,1.47,-9.1],rear:[.86,1.47,9.1]},skoda:{front:[.8,1.2,-12.98],rear:[.8,1.2,12.98]}, // B1821
}
const clamp=v=>Math.max(0,Math.min(1,v))
export const far=170,shown=56,pools=26
// B1982: what drives (lamps.js driven()) within CLOSE metres of a or b, and what is further off: the first is a sixth of all.
export const CLOSE=128
export function split(list,a,b,near,rest){
  for(const v of list){
    const {x,z}=v.pos
    ;(v.me||Math.abs(x-a.x)<CLOSE&&Math.abs(z-a.z)<CLOSE||Math.abs(x-b.x)<CLOSE&&Math.abs(z-b.z)<CLOSE?near:rest).push(v)
  }
}

// Slowing harder than this (m/s²) is braking; lifting off the throttle is less. The lamp stays on a moment,
// so that other players' speeds, which come in steps, do not make it flicker.
export const braking=2.4,linger=.28
const lag=.16,standing=.25
export const fresh=()=>({v:0,left:0})
export function brake(s,speed,dt){
  const v=Math.abs(speed)||0
  s.v+=(v-s.v)*(1-Math.exp(-dt/lag))
  if((s.v-v)/lag>braking||v<standing)s.left=linger
  else s.left=Math.max(0,s.left-dt)
  return s.left>0
}
// How bright the glow round each lamp is. Cars keep their headlamps on by day too, as the law asks, but only the night
// shows the pool on the road, and by day the tail lamps are off until they brake (B1772). One front lamp of a badly dented car is out, a wreck is dark.
export function glow(night,braked,wear=0,out={}){
  const on=wear>=3?0:1,n=clamp(night)
  out.front=on*(.12+.88*n);out.other=wear>=2?0:on*(.12+.88*n);out.road=on*n*(wear>=2?.6:1);out.rear=on*(braked?.75+.25*n:.52*n);out.red=on*(braked?n:.18*n)
  return out
}
// A lamp is seen from its own side only and fades with distance.
export const facing=(dot,d)=>clamp(dot*2.2+.25)*clamp((far-d)/50)
// B1716: the glow round a headlight: metres across, its growth per metre away (a far lamp keeps a visible point) and its
// share of the lamp's level. By the deep night it had grown to 1.25 m, wider than the 1.2 m between a car's two lamps,
// and the pair melted into one white blot (these glows, not the bloom); now it stays smaller than the gap up to 45 m.
export const HEAD={size:.5,dusk:.75,deep:.62,grow:.018,deepGrow:.011,deepLevel:.75}
export function headGlow(night,deep=0,out={}){
  const k=clamp(deep),dusk=HEAD.size+HEAD.dusk*clamp(night)
  out.size=dusk+(HEAD.deep-dusk)*k;out.grow=HEAD.grow+(HEAD.deepGrow-HEAD.grow)*k;out.level=1+(HEAD.deepLevel-1)*k
  return out
}
// The glow of a lamp r 0..1 from its middle, as the screen shows it (lamps.js glowTexture: the picture is sRGB). rob
// (26.12): the old one faded in linear light only, and the screen's encoding lifted its faint skirt into an even disc
// with an edge. A small burnt-out core and a haze that is gone long before the edge.
export const GLARE={core:.13,skirt:.21,haze:.75}
export function glare(r,q=GLARE){
  if(r>=1)return 0
  return Math.min(1,(1.15*Math.exp(-((r/q.core)**2))+q.haze*Math.exp(-r/q.skirt))*(1-r*r)**2)
}
// The tail lamps: a lit red lens and little round it. Metres across. B2452: rob (2.01.2027): still odd balls of fire, not light from
// inside the lamp: braking had blown the glow up to a metre, a round ball before the body. The glass itself is what one sees
// (light-kit-rules.js glassGlsl), and braking makes the glass brighter, the glow hardly wider. Close by only a breath of it is left round the
// lens, no larger than the lens; it comes up where the glass gets too small to be seen (BEHIND: from, to, metres; least: its share close by).
export const TAIL={size:.22,brakeSize:.27,night:.1}
export const BEHIND={from:12,to:55,least:.22}
export const behindGlow=d=>{const t=clamp((d-BEHIND.from)/(BEHIND.to-BEHIND.from));return BEHIND.least+(1-BEHIND.least)*t*t*(3-2*t)}
// The headlights' glow is that much wider than headGlow says: most of what is seen of it is its middle.
export const FRONT_GLOW=1.7
export const tailSize=(braked,night)=>(braked?TAIL.brakeSize:TAIL.size)*(1+TAIL.night*clamp(night))
// B1318: close by the glow is smaller: turned to the camera it stood in front of the car's own bonnet and grille (the
// player's own car is seen from 4-8 m) and burnt them white. From HEAD_NEAR[1] metres on it is as large as ever.
export const HEAD_NEAR=[8,35],headLeast=.42
export const nearGlow=d=>{const t=clamp((d-HEAD_NEAR[0])/(HEAD_NEAR[1]-HEAD_NEAR[0]));return headLeast+(1-headLeast)*t*t*(3-2*t)}
// The pool of the two front lamps on the road: across -1..1, along 0..1.
// B2410: two of the patches below side by side, so a car looks the same as it comes closer (FAR.front).
const ASIDE=.63 // metres from a car's middle to its lamp, about
export const pool=(across,along)=>{const x=across*BEAM.wide/2,w=LONE.wide/2;return clamp(lone((x-ASIDE)/w,along)+lone((x+ASIDE)/w,along))}
// B1641: the pools of light on the ground (the headlights' here, the street lamps' in night.js) light what they fall
// on instead of being added to it: the picture there is multiplied by 1 + the pool (lamps.js layer), so dark asphalt
// gains little, a red lane stays red and snow, which sends back most of the light, gains most, and a pool can at most
// double what is there; added, a car facing the camera washed the road white. Their size in metres (long down the
// road, wide across; a single front lamp's smaller) and level against the lamp's colour, less on snow (winter.js
// cover). B1225 had 30 × 17 m (16 × 8) at .55, the rear lamps' 3.4 × 3.2 at .5.
export const BEAM={long:20,wide:10,smallLong:11,smallWide:5.5,level:.32,rearLong:3.4,rearWide:3.2,rear:.3,snow:.6,night:3.1}
// B2410: FAR: over these metres from the camera the one patch of a pair far off turns into one of each lamp (lamps.js draws both there).
// B2267: one lamp's own patch, for the vehicles near the camera: it starts as wide as the lens, right in front
// of that lamp, and opens towards the far end, so the road shows two patches that melt into one some metres on. across -1..1
// over LONE.wide metres, along 0..1; two of them side by side are as bright as the pair's one patch (pool) is there.
export const FAR={front:[36,46],rear:[24,32]},LONE={wide:7,rearWide:2.4,rearLong:3,far:BEAMS.high.long} // far: with the high beams
export const lone=beamPatch // B2410: light-kit-rules.js
// The patch of a tail lamp or an indicator: from the lens outwards, soft all round.
export function stub(across,along){
  const w=.16+.5*along,start=clamp(along/.08)
  return clamp(Math.exp(-((across/w)**2)*1.6)*start*clamp((1-along)/.9)**1.6*clamp((1-Math.abs(across))*3))
}
// B2267: the player's own real light is one, but shines as from two lamps (twin() below): its place is midway and what is
// over the whole metres of its reach is how far to each side of it a lamp stands. A light with a whole reach is one lamp.
export const reach=(metres,half)=>Math.round(metres)+Math.min(.98,Math.max(0,half))
export const halfOf=distance=>distance-Math.floor(distance)
// The shader's share of it: chunk is three.js's lights_pars_begin; back with a spot light whose reach has a fraction seen
// from both lamps, each with a bright middle to its beam, for the price of one light.
const spotFrom=/(void getSpotLightInfo\([^]*?float spotAttenuation = )(getSpotAttenuation\( spotLight\.coneCos, spotLight\.penumbraCos, angleCos \);)/
export function twin(chunk){
  if(!spotFrom.test(chunk))throw new Error('lamps: three.js has another spot light')
  return chunk.replace(spotFrom,`$1$2
		float lampHalf = fract( spotLight.distance );
		if ( lampHalf > .01 ) {
			vec3 lampSide = normalize( cross( ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz, spotLight.direction ) ) * lampHalf;
			vec3 lampUp = ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz, lampU = normalize( lVector + lampSide ), lampV = normalize( lVector - lampSide );
		float lampA = dot( lampU, spotLight.direction ), lampB = dot( lampV, spotLight.direction );
			spotAttenuation = .5 * ( getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, lampA ) + getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, lampB ) )
				+ .45 * ( smoothstep( .982, .9995, lampA ) + smoothstep( .982, .9995, lampB ) );
			// B2410: a low beam ends sharply above, a little higher on the right.
			if ( spotLight.distance < 100. ) spotAttenuation *= 1. - .75 * smoothstep( 0., .025, dot( spotLight.direction - .5 * ( lampU + lampV ), lampUp ) - .055 - .04 * smoothstep( 0., .12, - dot( lampU, normalize( lampSide ) ) ) );
		}`)
}
// B2267: an indicator's lamp stands this far outside the headlight's or tail lamp's point; its glow and its patch's strength.
export const WINK={out:.1,size:.24,pool:.34}
// Where the indicators of a kind are on its right side, front and rear. B2410: the glass of its model, or, where it has none of its own,
// beside the lens and as deep in the body's corner as it reaches back there (overtake.js and accident.js hang an amber lamp there: loose).
export function winkers(kind){
  const face=faceFor(kind);if(face)return [face.turnFront.at,face.turnRear.at]
  const {front:f,rear:r}=spots[kind]||spots.Car
  return [[f[0]+WINK.out,f[1],f[2]+.07],[r[0]+WINK.out,r[1],r[2]-.07]]
}
export const loose=kind=>faceFor(kind)?[]:winkers(kind)
// B2410: the lamps of a kind the light comes from, as car-lamps-rules.js faceOf has them for the cars.
const made=new Map()
export function faceAt(kind){
  let q=faceFor(kind)??made.get(kind)
  if(!q){
    const {front,rear}=spots[kind],[a,b]=winkers(kind),s=sourcesOf(kind),as=(at,source)=>({at,source,lens:{w:.15,h:.12}})
    made.set(kind,q={front:as(front,s.front),rear:as(rear,s.rear),turnFront:as(a,s.turn),turnRear:as(b,s.turn),back:as([rear[0]-.14,rear[1]-.04,rear[2]],'halogen')})
  }
  return q
}
// B1716: in the deep night (0-1, light-rules.js deep) the road is nearly black, so the pools are this much stronger.
export const beamGain=(deep=0,snow=0)=>1+(BEAM.night-1)*clamp(deep)*(1-.6*clamp(snow))
export const beamLevel=(level,snow=0)=>level*(1-(1-BEAM.snow)*clamp(snow))
// A pool is laid on the ground as a GRID × GRID grid, each corner of it lifted or lowered onto the ground there:
// one flat quad floated over a dip in front of whatever stood in it and was drawn over its foot (B1641, as the wet
// streaks, wet-reflect-rules.js ROWS). Corner (i, j) of the grid lies at local (i/GRID - .5, j/GRID - .5).
export const GRID=3
export const corner=(i,j)=>[i/GRID-.5,j/GRID-.5]
// B1643: a grid cell is 5 m across under a street lamp (6.7 x 3.3 under a car's beam), and its corners alone left
// whatever rose between them under the pool: a pavement on its kerb's lift (kerb-rules.js KERB.rise .14) between
// corners on the road or a plaza hid the pool there, and the unlit pavement showed as a long dark wedge running up to
// whatever stood at its end (a sign by the cycle lane, Toompuiestee). So the ground is sampled every COVER.step
// metres at most (most samples a cell's side), and each cell's corners are raised together by as much as the ground
// rises over the pool's plane anywhere in the cell, up to COVER.cap (a deck or a wall is another level, not a bump).
export const COVER={step:1.25,most:6,cap:.4}
// Samples per cell along a side of `metres` (the pool's size along it): at least 1, at most COVER.most.
export const samples=metres=>Math.max(1,Math.min(COVER.most,Math.ceil(Math.abs(metres)/GRID/COVER.step)))
// B1837: a memory of the last `most` answers or more: when it is full the older half goes, but for what was asked for
// since, so nothing in use is ever forgotten all at once.
export function memory(most){
  let young=new Map(),old=new Map()
  const set=(k,v)=>{if(young.size>=most&&!young.has(k)){old=young;young=new Map()}young.set(k,v)}
  return {set,clear(){young.clear();old.clear()},get(k){
    let v=young.get(k)
    if(v===undefined&&(v=old.get(k))!==undefined)set(k,v)
    return v
  }}
}
// How many pools already laid are laid anew in one frame once the ground has changed, the nearest lamps' first.
export const RELAY=4
// rises: how far each sample point must rise along the pool's up to lie on the ground there, a lattice of
// (GRID*su+1) by (GRID*sv+1) points, row by row from local y -.5 (index q*(GRID*su+1)+p at local
// (p/(GRID*su)-.5, q/(GRID*sv)-.5)). Returns the (GRID+1)² corner rises (index j*(GRID+1)+i) such that the pool, drawn
// as three.js PlaneGeometry(1,1,GRID,GRID) splits each cell (its diagonal from corner (i,j) to (i+1,j+1)), lies on or
// over every sample. base: an array of the caller's own for them, if it has one.
const N=GRID+1,up=new Float64Array(N*N)
export function overGround(rises,su,sv,base=new Float64Array(N*N)){
  const W=GRID*su+1
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)base[j*N+i]=rises[j*sv*W+i*su]
  up.fill(0)
  for(let cj=0;cj<GRID;cj++)for(let ci=0;ci<GRID;ci++){
    const k=cj*N+ci,p00=base[k],p10=base[k+1],p01=base[k+N],p11=base[k+N+1],a1=p11-p01,b1=p01-p00,a2=p10-p00,b2=p11-p10
    let most=0
    for(let b=0;b<=sv;b++){
      const t=b/sv,row=(cj*sv+b)*W+ci*su,t1=t*b1,t2=t*b2
      for(let a=0;a<=su;a++){const s=a/su,v=rises[row+a]-(t>=s?p00+s*a1+t1:p00+s*a2+t2);if(v>most)most=v}
    }
    if(most>COVER.cap)most=COVER.cap
    for(let q=k;q<=k+N;q+=N){if(most>up[q])up[q]=most;if(most>up[q+1])up[q+1]=most}
  }
  for(let k=0;k<base.length;k++)base[k]+=up[k]
  return base
}
// B1837: three.js works out a spot light's whole share of every pixel, gloss too, even when the light is dark, as the
// player's own beam is all day. chunk: its lights_fragment_begin; back with that step only where the light shines.
const spotStep=/(getSpotLightInfo\( spotLight, geometryPosition, directLight \);[^]*?)(RE_Direct\( directLight, [^;]*;)/
export function darkSpot(chunk){
  if(!spotStep.test(chunk))throw new Error('lamps: three.js has another spot light chunk')
  return chunk.replace(spotStep,'$1if ( directLight.visible ) $2')
}
// B2410: for what moves: the height between the four whole metres round a place. By the nearest one alone the patch of a car on a slope jumped
// each time one of its corners came over the next metre.
export function groundNear(height,x,z){
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j
  return (height(i,j)*(1-u)+height(i+1,j)*u)*(1-v)+(height(i,j+1)*(1-u)+height(i+1,j+1)*u)*v
}
// A device that draws slower than this many seconds a frame on average gets the simple lamps.
export const sluggish=.045
export const pace=(mean,dt)=>mean+(Math.min(dt,.2)-mean)*.01
