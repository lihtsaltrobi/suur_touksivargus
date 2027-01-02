// B1261: puddles (puddle-rules.js). Around the camera, as far as it can be told (B2422), every 5 m cell of paved ground may hold a hollow; after rain
// it fills into a puddle that mirrors the sky, more so the flatter one looks across it, and shrinks as it dries.
// B1249: and the houses, cars and people round it, sharp (street-mirror-rules.js), the people in their shape (B1961).
// One instanced, soft-edged blob for all of them. None in snow or in the minigames.
import {T} from './art.js'
import {lift,decal} from './road-layers.js'
import {cell,most,BLOCK,SEEN,wetness,hollow,size,fits,seenTo,blocksAt} from './puddle-rules.js'
import {forecast,today} from './weather.js'
import {wet} from './wet.js'
import {carLight} from './car-shine.js'
import {calm,soak} from './wet-rules.js'
import {overcastAt} from './sky-rules.js'
import {street} from './street-mirror.js'
import {mirrorGlsl} from './street-mirror-rules.js'
import {citySeconds,daylightAt} from './clock.js'
import {now} from './season.js'
import {paving} from './surface.js'
import {skyNow} from './view.js'
import {inside} from './shapes.js'
import {sendUsed} from './effect-view.js'
import {tide} from './sea.js'
import {shader as ringShader,ringUniforms} from './ring-rules.js'
import {onFrame,testApi,G,w,p,net,town,scene,camera} from './game.js'

// A blob: a centre, an inner ring that is fully wet and a ragged rim that fades out.
function blob(n=28){
  const pos=[0,0,0],edge=[1],index=[]
  for(let i=0;i<n;i++){
    const a=i/n*Math.PI*2,r=1+.13*Math.sin(3*a+.7)+.08*Math.sin(5*a+2.1)+.05*Math.sin(9*a)
    pos.push(Math.cos(a)*r*.62,0,Math.sin(a)*r*.62,Math.cos(a)*r,0,Math.sin(a)*r);edge.push(1,0)
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=1+i*2,b=1+j*2
    index.push(0,b,a,a,b,a+1,b,b+1,a+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('edge',new T.Float32BufferAttribute(edge,1))
  g.setIndex(index);return g
}
const sky={value:new T.Color()},zenith={value:new T.Color()},deep={value:new T.Color()}
const material=new T.MeshBasicMaterial({transparent:true,opacity:.88,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:decal})
material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{puddleSky:sky,puddleZenith:zenith,puddleDeep:deep,puddleTime:tide},street,ringUniforms)
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float edge;\nvarying float vEdge;\nvarying float vPuddleShows;\nvarying vec3 vPuddleView;\nvarying vec3 vPuddleAt;')
    .replace('#include <project_vertex>','#include <project_vertex>\n\tvEdge = edge;\n\tvPuddleView = - mvPosition.xyz;\n\tvPuddleAt = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;'
    +`\n\tvec3 puddleMiddle = ( modelMatrix * instanceMatrix[3] ).xyz;
	float puddleTo = sqrt( ${(2*SEEN.pixels/SEEN.least).toFixed(1)} * length( instanceMatrix[0].xyz ) * clamp( cameraPosition.y - puddleMiddle.y, ${SEEN.eye.map(v=>v.toFixed(1)).join(', ')} ) );
	vPuddleShows = 1.0 - smoothstep( ${SEEN.whole}, 1.0, distance( cameraPosition, puddleMiddle ) / max( puddleTo, 0.01 ) );`)
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vEdge;\nvarying float vPuddleShows;\nvarying vec3 vPuddleView;\nvarying vec3 vPuddleAt;\nuniform vec3 puddleSky;\nuniform vec3 puddleZenith;\nuniform vec3 puddleDeep;\nuniform float puddleTime;\nuniform float waterRain;\n'+mirrorGlsl({sharp:true,folk:true})+ringShader)
    .replace('vec4 diffuseColor = vec4( diffuse, opacity );',`vec3 puddleUp = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
	float puddleFacing = clamp( dot( normalize( vPuddleView ), puddleUp ), 0.0, 1.0 );
	// Looking down it mirrors the sky overhead, looking across it the horizon.
	vec3 puddleMirror = mix( puddleSky, puddleZenith, puddleFacing );
	// B1264: the rain's rings break the picture.
	vec2 puddleRings = waterRain > 0.01 ? rainSlope( vPuddleAt.xz, puddleTime, waterRain ) * 0.35 : vec2( 0.0 );
	vec3 puddleRay = reflect( normalize( vPuddleAt - cameraPosition ), normalize( vec3( puddleRings.x, 1.0, puddleRings.y ) ) );
	puddleRay.y = abs( puddleRay.y );
	vec4 puddleStreet = streetMirror( vPuddleAt, puddleRay, 0.0 );
	puddleMirror = puddleMirror * ( 1.0 - puddleStreet.a ) + puddleStreet.rgb;
	vec4 diffuseColor = vec4( mix( puddleDeep, puddleMirror, 0.25 + 0.75 * pow( 1.0 - puddleFacing, 3.0 ) ), opacity * vPuddleShows * smoothstep( 0.0, 0.45, vEdge ) );`)
}
const mesh=new T.InstancedMesh(blob(),material,most)
mesh.count=0;mesh.frustumCulled=false;mesh.userData.byBox=true;mesh.renderOrder=1;mesh.name='puddles'
const UNEVEN=.06 // metres between a puddle's middle and its ends
const wetSky=new T.Color(0xc4ccd6),darkWater=new T.Color(0x1a1d22)
// Whether something stands or hangs over x, z: a canopy, a house over the street.
function under(list,x,z,y){
  if(list)for(const b of list)if(b.h>y&&inside(b,x,z,0))return true
  return false
}
function spotIn(t,h){
  if(!paving(h.x,h.z)||!paving(h.x+h.rx,h.z)||!paving(h.x-h.rx,h.z))return null
  const y=town.height(h.x,h.z),r=Math.max(h.rx,h.rz)
  const slope=Math.max(Math.abs(town.height(h.x+r,h.z)-y),Math.abs(town.height(h.x-r,h.z)-y),Math.abs(town.height(h.x,h.z+r)-y),Math.abs(town.height(h.x,h.z-r)-y))/r
  // B1249: water lies level: where the ground rises under one end it would come up through the puddle in a straight cut.
  if(slope*r>UNEVEN||!fits({paved:true,water:town.water?.(h.x,h.z),slope,deck:Math.abs(town.height(h.x,h.z,y+40)-y)}))return null
  if(under(t.covers,h.x,h.z,y+.3)||under(t.solids,h.x,h.z,y+.3))return null
  return {...h,y,c:Math.cos(h.turn),n:Math.sin(h.turn),s:0}
}
// What each block of the ground holds, worked out once its tile stands, a little in a picture, the nearest first (B2422).
const blocks=new Map(),SIDE=BLOCK/cell,MOST=400 // 'i,j' => {spots, built: when its tile was, k: the next cell, or -1 when all are done}
const PIECE=.3 // ms of a picture
let wanted=[]
function look(){
  const until=performance.now()+PIECE
  for(const [i,j] of wanted){
    const key=i+','+j,t=town.current((i+.5)*BLOCK,(j+.5)*BLOCK)
    if(!t?.built)continue // looked at once it stands
    let b=blocks.get(key)
    if(b?.built===t.built){if(b.k<0)continue}
    // (Built anew it keeps its puddles till the new ones are known.)
    else{b={spots:[],old:b?.spots,built:t.built,k:0};blocks.set(key,b)}
    for(;b.k<SIDE*SIDE;b.k++){
      if(performance.now()>until)return
      const h=hollow(i*SIDE+b.k%SIDE,j*SIDE+Math.floor(b.k/SIDE)),spot=h&&spotIn(t,h)
      if(spot)b.spots.push(spot)
    }
    b.k=-1;b.old=null;lastT=-1 // shown in the next picture
  }
  wanted.length=0
}
function around(x,z){
  wanted=blocksAt(x,z)
  if(blocks.size>MOST){const near=new Set(wanted.map(q=>q.join()));for(const key of blocks.keys())if(!near.has(key))blocks.delete(key)}
}
// B1244: the sky's colour is a display colour, much brighter than the light dark asphalt sends back; scaled to it.
const SKY=.35
let wetAt=-1,soakedAt=-1,streets=0,lastX=NaN,lastZ=NaN,lastT=-1,tiles=-1,near=[]
export const puddles={on:true,wet:0,shown:[],blocks}
onFrame(506,dt=>{
  if(!scene||!camera||!town)return
  if(!mesh.parent)scene.add(mesh)
  const t=G.elapsed??0,city=!w.game&&p.room==='city'
  const seconds=citySeconds(net.now(),net.epoch)
  if(t-wetAt>1||wetAt<0){wetAt=t;puddles.wet=wetness(seconds,now.season,forecast)}
  // B1244: the streets, roofs and wall feet themselves (wet.js): the shared weather (B2432: soak), asked four times a city second so
  // its steps never show, the sun that dries them, and the sky they mirror, as the puddles do.
  if(Math.abs(seconds-soakedAt)>=.25){soakedAt=seconds;streets=soak(seconds,now.season,forecast)}
  const s=wet.state.value;s.x=city?streets:0
  s.y=daylightAt(G.minutes)*(1-today.cloud)
  carLight.carWet.value=now.season==='winter'?0:s.x // B2432: the clothes with them
  wet.calm.value=calm(daylightAt(G.minutes),overcastAt(today.cloud)) // B1742, B1206
  // B1262: low down the fog's colour, high up the top of the sky, which the wet road mirrors by its angle (wet.js).
  wet.sky.value.copy(scene.fog?.color||wetSky).lerp(skyNow.zenith,.1).multiplyScalar(SKY)
  wet.zenith.value.copy(skyNow.zenith).lerp(scene.fog?.color||wetSky,.3).multiplyScalar(SKY)
  const off=!puddles.on||!!w.game||puddles.wet<=0
  if(off){mesh.visible=false;puddles.shown.length=0;return}
  const {x:cx,y:cy,z:cz}=camera.position
  if(Math.abs(cx-lastX)>3||Math.abs(cz-lastZ)>3||t-lastT>.5||town.changes!==tiles){ // (a tile that has just come has its puddles at once)
    tiles=town.changes;around(cx,cz);near=wanted.slice()
    lastX=cx;lastZ=cz;lastT=t
    const list=puddles.shown,e=mesh.instanceMatrix.array;list.length=0
    for(const [i,j] of near){
      const b=blocks.get(i+','+j);if(!b)continue
      for(const h of b.old??b.spots){
        const s=h.s=size(h,puddles.wet);if(s<=.02)continue
        const d=Math.hypot(h.x-cx,h.y-cy,h.z-cz);if(d>seenTo(h.rx*s,cy-h.y)+5)continue // (5: what the camera may move till the next look)
        if(list.length>=most)break
        const o=list.length*16,w=h.rx*s,l=h.rz*s;list.push(h)
        e.fill(0,o,o+16);e[o]=h.c*w;e[o+2]=-h.n*w;e[o+5]=1;e[o+8]=h.n*l;e[o+10]=h.c*l
        e[o+12]=h.x;e[o+13]=h.y+lift.symbol+.01;e[o+14]=h.z;e[o+15]=1 // B1610: over the road and its paint (road-layers.js)
      }
    }
    mesh.count=list.length;if(mesh.count)sendUsed(mesh.count,mesh.instanceMatrix)
  }
  if(wanted.length)look()
  // The sky they mirror: the fog's colour, a little paler by day, and overhead the top of the sky (view.js skyNow,
  // by the hour and the weather, B1541); the water itself dark, darker at night.
  const day=daylightAt(G.minutes)
  sky.value.copy(scene.fog?.color||wetSky).lerp(wetSky,.25*day)
  zenith.value.copy(skyNow.zenith).lerp(sky.value,.35)
  deep.value.copy(darkWater).multiplyScalar(.4+.6*day)
  mesh.visible=mesh.count>0
},{turn:true})
testApi({puddles,wet:{get streets(){return wet.state.value.x},get sun(){return wet.state.value.y}}})
