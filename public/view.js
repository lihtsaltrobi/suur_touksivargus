// The sky, the daylight and the third-person camera behind the player.
import {onHorse} from './riding-rules.js'
import {T,orb,group,batch,white} from './art.js'
import {feet} from './foot-clock.js'
import {inside,solid} from './city.js'
import {ceiling} from './office-rules.js'
import {enclosed} from './physics.js'
import {bulk} from './trucks-rules.js'
import {frameShoulder,measureRoom,nearby} from './shoulder.js'
import {zoomed,pull} from './aim.js'
import {weather,today,sight,MORE} from './weather.js'
import {now as year} from './season.js'
import {level} from './quality.js'
import {walled} from './shelter-rules.js'
import {coverGrid,refresh,topAt} from './roof-rules.js'
import {daylightAt,sunWay,sunDisc,moonDisc,moonPhase,lightShare,roomWay,sunPower,citySeconds} from './clock.js'
import {sunBox} from './shadow-rules.js'
import {key,evening,afterglow,moonlight,sunColor,shadow} from './light-rules.js'
import {cascades,redraw} from './csm.js'
import {patient} from './patient.js'
import './slices.js' // B1982: a picture's work in pieces
import './repeats.js' // B1982: values the graphics card has already are not sent again
import {exposureFor} from './tone-rules.js'
import {toneMode} from './tone.js'
import {skyAt,cloudsAt,bodiesAt,skyShader,bodiesShader} from './sky-rules.js'
import {skylit,stats as skyStats} from './skylight.js'
import {wallLit} from './wall-light.js'
import * as sound from './sound.js'
import {G,onFrame,testApi,p,w,net,scene,camera,copter,floor,roof,renderer} from './game.js'
import {aiming,steady,gun,strayNow,coneNow,sightFov} from './weapons-play.js'
import {aboard,looking} from './input.js'
import {wrap,settle,blend,back} from './ride-look.js'
import {shakeAmount,levelHorizon} from './camera-settings.js'
import {wobble,phases} from './shake-rules.js'
import {shoulderSide} from './shoulder-side.js'
import {pick} from './shoulder-side-rules.js'
import {firstPerson} from './first-person.js'
import {eyes,bonnet,allowed} from './first-person-rules.js'
import {skiing} from './ski.js'
import {spring,follow,reach,aboveGround,clearance} from './camera-follow-rules.js'
import {viewZoom} from './camera-zoom.js'
import {known} from './light-list.js'
import {live} from './live-room.js'
import {lightNow} from './light-now.js'
export {lightNow}
const {actors}=G
// B1636: the phases of the shake under way (shake-rules.js), drawn anew when one starts.
let shook=null

let sky,sun,dome,updateWeather
// B1541: the sky's colours this frame (sky-rules.js), shared by the dome and the clouds; skyNow for puddle.js.
const skyUniforms={skyZenith:{value:new T.Color()},skyMid:{value:new T.Color()},skyHorizon:{value:new T.Color()},
  skyGlow:{value:new T.Color()},skySun:{value:new T.Vector4(0,1,0,0)}}
const cloudUniforms={cloudTop:{value:new T.Color()},cloudSide:{value:new T.Color()},cloudUnder:{value:new T.Color()},cloudRim:{value:new T.Color()},cloudLight:{value:new T.Vector4(0,1,0,0)}}
// B1206: the sun and the moon the dome draws: their ways and how much they show, the sun's colour and size, the moon's phase.
const bodyUniforms={sunAt:{value:new T.Vector4(0,1,0,0)},sunDisc:{value:new T.Vector4()},moonAt:{value:new T.Vector4(0,1,0,0)},moonLook:{value:new T.Vector3(0,1,0)}}
export const skyNow={zenith:skyUniforms.skyZenith.value}
const cloudMaterial=new T.MeshBasicMaterial({fog:false,toneMapped:false})
cloudMaterial.onBeforeCompile=s=>{
  Object.assign(s.uniforms,skyUniforms,cloudUniforms)
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCloudAt;')
    .replace('#include <project_vertex>',`#include <project_vertex>
	vec4 cloudAt = vec4( transformed, 1.0 );
	#ifdef USE_INSTANCING
		cloudAt = instanceMatrix * cloudAt;
	#endif
	vCloudAt = ( modelMatrix * cloudAt ).xyz;`)
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
${skyShader}
uniform vec3 cloudTop;
uniform vec3 cloudSide;
uniform vec3 cloudUnder;
uniform vec3 cloudRim;
uniform vec4 cloudLight;
varying vec3 vCloudAt;`).replace('#include <opaque_fragment>',`vec3 cloudNormal = normalize( cross( dFdx( vCloudAt ), dFdy( vCloudAt ) ) );
	vec3 cloudColor = mix( cloudSide, cloudTop, smoothstep( -0.1, 0.7, cloudNormal.y ) );
	cloudColor = mix( cloudColor, cloudUnder, smoothstep( -0.05, -0.6, cloudNormal.y ) );
	// B1257: a side turned from the light (the sun's or the moon's way, cloudLight) goes a soft blue-grey, the one towards
	// it stays bright, and the thin edge of a cloud before the sun shines.
	vec3 cloudWay = vCloudAt - cameraPosition;
	float cloudFace = dot( cloudNormal, cloudLight.xyz );
	cloudColor *= 1.0 - cloudLight.w * vec3( 1.0, 0.8, 0.45 ) * ( 1.0 - smoothstep( -0.55, 0.6, cloudFace ) );
	cloudColor += cloudRim * max( cloudFace, 0.0 ) * ( 1.0 - max( cloudNormal.y, 0.0 ) );
	vec3 cloudEye = normalize( cloudWay );
	float cloudBefore = max( dot( cloudEye, cloudLight.xyz ), 0.0 ), cloudThin = 1.0 - abs( dot( cloudNormal, cloudEye ) );
	cloudColor += cloudRim * 5.0 * cloudBefore * cloudBefore * cloudBefore * cloudBefore * cloudThin * cloudThin;
	outgoingLight = mix( cloudColor, skyAt( cloudWay ), smoothstep( 520.0, 1060.0, length( cloudWay ) ) );
	#include <opaque_fragment>`)
}
// B1260: splashes land on the same roofs.
const roofs=coverGrid()
export const roofAt=(x,z)=>topAt(roofs,x,z)
export function lights(){
  sky=known(new T.HemisphereLight(0xc6deff,0xd7bfde,1.75))
  sun=known(new T.DirectionalLight(0xfff0cc,2.1))
  sun.castShadow=true;sun.shadow.mapSize.set(shadow.size,shadow.size)
  Object.assign(sun.shadow.camera,{left:-shadow.reach,right:shadow.reach,top:shadow.reach,bottom:-shadow.reach,near:1,far:160})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;sun.shadow.radius=shadow.radius
  scene.add(sky,sun,sun.target)
  // B1215: further maps of the sun's shadow ahead of the camera on the better tiers (csm.js), after the sun in the scene.
  cascades(scene,sun,renderer)
  patient(renderer,scene,redraw) // B1837
  // B1541: the sky is a gradient worked out for each pixel from the direction it is seen in (sky-rules.js), with the
  // sunset's glow round the sun's side of the horizon. B1573: its own colour, not tone mapped with the lit world.
  // B1674: just within the camera's far plane (main.js).
  dome=new T.Mesh(new T.SphereGeometry(1090,32,36),new T.ShaderMaterial({uniforms:{...skyUniforms,...bodyUniforms},side:T.BackSide,fog:false,depthWrite:false,toneMapped:false,
    // B1385: the sky is drawn last and at the very back, so only where nothing else stands.
    vertexShader:`varying vec3 vSkyWay;
void main() {
	vec4 at = modelMatrix * vec4( position, 1.0 );
	vSkyWay = at.xyz - cameraPosition;
	gl_Position = projectionMatrix * viewMatrix * at;
	gl_Position.z = gl_Position.w;
}`,
    fragmentShader:`${skyShader}
${bodiesShader}
varying vec3 vSkyWay;
void main() {
	gl_FragColor = vec4( skyBodies( normalize( vSkyWay ), skyAt( vSkyWay ) ), 1.0 );
	#include <colorspace_fragment>
	gl_FragColor.rgb += ( fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5 ) / 255.0; // no bands
}`}))
  dome.renderOrder=2;scene.add(dome)
  // B1916: a clear day until the first frame of play, for the welcome screen.
  const clear=skyAt(),u=skyUniforms
  for(const [k,c] of [[u.skyZenith,clear.zenith],[u.skyMid,clear.mid],[u.skyHorizon,clear.horizon],[u.skyGlow,clear.glow]])k.value.setHex(c)
  // Clouds stand still over the whole playable area and drift with the wind,
  // so moving players pass under them instead of carrying them along.
  const clouds=group(scene)
  for(let i=0;i<10;i++)for(let j=0;j<10;j++){
    // The pattern repeats every five cells (cloudPeriod in weather.js).
    const u=i%5,v=j%5,x=-2300+i*340+(u*37+v*13)%97,z=-1500+j*340+(u*11+v*29)%83,k=u+v*3
    // Above the tallest landmark, Oleviste at 124 m, so no tower pokes through a cloud.
    const size=1+(k%4)*.35
    for(let n=-2;n<=2;n++){
      const high=n===0?13:n===1?6:n===-1?4:0
      orb(clouds,white,x+n*13*size,164+k%7*12+high*size*.48,z+(n%2)*6,37*size,(9+high)*size,29*size)
    }
  }
  batch(clouds)
  // Clouds are beyond the street fog. B1541: each facet takes the colour of the way it faces (sky-rules.js
  // cloudsAt): white tops by day, at sunset lilac tops, pink undersides lit by the sun from below and a warm rim
  // on the sun's side, dim at night. Far off they fade into the sky behind them.
  for(const cloud of clouds.children){
    cloud.castShadow=cloud.receiveShadow=false
    cloud.material=cloudMaterial
  }
  updateWeather=weather(scene,sky,sun,clouds,sound.thunder)
  return sun
}
// Camera offset to the right: per metre of camera distance, and in metres at the crosshair.
let shoulder=.135
// B943: the last passenger view, which the walking camera eases out of after the ride.
const rode={on:false,yaw:0,d:0,h:0,e:0}
// B1114: the camera's soft anchor and its speed; B1115: the arm's length after a wall let go.
const anchor={x:0,y:0,z:0,vx:0,vy:0,vz:0,set:false},arm={d:null}
// B2079: the deck under the walker moved (yacht.js): the soft anchor goes along.
export const carryView=f=>{if(anchor.set)f(anchor)}
export const twilightSun=new T.Color(0xffad74)
const tint=new T.Color()
// The ring around the crosshair shows how far a shot may stray. It closes while aiming.
export const cross=document.querySelector('#cross')
let ring=-1,flies=null,scopes=null
export function drawCross(){
  const exact=steady(),spread=w.game?.manifest.peaceful?0:strayNow(exact)+coneNow(exact)
  // B1982: written only when they change, here and in the hooks like it: the app's own page model works each write out anew.
  const flying=!!copter.flying,scoped=!!exact&&!!gun().scope
  if(flying!==flies)document.body.classList.toggle('flying',flies=flying)
  if(scoped!==scopes)document.body.classList.toggle('scoped',scopes=scoped)
  const size=Math.round(spread/Math.tan(camera.fov*Math.PI/360)*innerHeight/2)
  if(size===ring)return
  ring=size
  cross.style.setProperty('--ring',size+'px');cross.classList.toggle('spread',size>0)
}
// B1989: the welcome screen (join.js) under the game's own fill and reflections of a clear noon: lit in a way of its own, its
// programs were none of the game's, and all were made anew after joining. No houses in the glass there (no eye). quality:
// the player's tier, which G.quality has only from the first frame of play; the wrong one would mean the other tier's programs.
export function welcomeLight(){
  const way=sun.position.clone().sub(sun.target.position).normalize()
  skylit(sky,{day:1,snow:year.season==='winter',way,sun:sun.color.getHex(),power:sun.intensity,quality:level()})
}
export function view(minutes,dt){
  // B1222: a room inside its house has a light of its own (near-light.js), so the street keeps its hour. The halls without
  // one (erm-hall.js, tartu-jaam-hall.js: they have no frame f) still get noon's light, eased in through the door.
  // seen: how light it is round the player, for the exposure and what goes by it.
  // B2074: a live room (live-room.js) has the city's own light, sky and weather.
  const apart=!!w.game&&!live(w),within=G.indoor&&!w.game?G.indoor.lit:0,lit=G.indoor?.f?0:within,outdoors=apart?1:daylightAt(minutes)
  const day=outdoors+(1-outdoors)*lit,seen=outdoors+(1-outdoors)*within
  const twilight=4*day*(1-day)
  // B1573: in the city a stronger, golden-afternoon sun as the key and a weaker sky as the fill (light-rules.js);
  // the rooms keep the light and exposure they were made for.
  const room=apart
  lightNow.day=seen;lightNow.sky=day;lightNow.room=room
  renderer.toneMappingExposure=exposureFor(toneMode(),seen,room)*lightNow.eye // B1303, B1304: for the chosen curve (tone.js); B1209: what the eye is used to (exposure.js)
  // B1206: the light dies away as it passes from the sun to the moon (clock.js handover); a lit room keeps its own.
  sun.intensity=sunPower(day)*(room?1:key(day)*(1+(evening(sunWay(minutes).y)-1)*day*(1-lit))*moonlight(day)*(1-(1-lightShare(minutes))*(1-lit)))
  sun.color.set(room?0xffdfb1:sunColor(minutes,day)).lerp(twilightSun,twilight)
  const eye=copter.at||p
  dome.position.set(eye.x,eye.y,eye.z)
  const time=net.now(),seconds=citySeconds(time,net.epoch)
  // B1055: no snow or rain where the camera is inside a building (last frame's camera).
  // B1083: and in the coach's window seat, which sits under the coach's own roof.
  // B1465: under a roof, canopy or upper storey only the drops below it go, so it still rains past the edge.
  const c=camera.position,sheltered=!!G.cabin||!!w.game?.under?.(c)||walled(nearby(G.solids||G.walls,c.x,c.z,1),c.x,c.y,c.z,inside)
  if(!apart)refresh(roofs,[G.solids||G.walls,G.covers],c.x,c.z,time/1000)
  const tier=MORE.tiers[Math.min(G.quality||0,MORE.tiers.length-1)];sight.more+=Math.max(-dt/3,Math.min(dt/3,tier-sight.more)) // B2422: another tier: in some seconds, not at once
  w.weather=updateWeather(seconds,p,apart,sheltered,dt,c,G.cab?.on?G.cab.roof:roofAt) // B2114: nor into the cab one sits in
  // Shadows fall where the camera is, and on the ground below a flying drone.
  const low=copter.flying?floor(eye.x,eye.z):p.y
  sun.target.position.set(eye.x,low,eye.z);const way=room?roomWay(minutes):sunWay(minutes),box=sunBox(way.y)
  sun.position.set(eye.x+box.distance*way.x,low+box.distance*way.y,eye.z+box.distance*way.z)
  if(sun.shadow.camera.far!==box.far){sun.shadow.camera.far=box.far;sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=box.bias}
  // B1541: the sky, the fog (the horizon's colour) and the clouds by the daylight and the weather (sky-rules.js).
  const weathered={day,cloud:today.cloud,flash:today.flash},s=skyAt(weathered),tone=cloudsAt(weathered),u=skyUniforms
  u.skyZenith.value.setHex(s.zenith);u.skyMid.value.setHex(s.mid);u.skyHorizon.value.setHex(s.horizon);u.skyGlow.value.setHex(s.glow)
  const disc=sunDisc(minutes),moon=moonDisc(minutes),b=bodiesAt({sunUp:disc.y,moonUp:moon.y,day,cloud:today.cloud,room}),v=bodyUniforms
  u.skySun.value.set(disc.x,disc.y,disc.z,s.glowStrength)
  tint.setHex(b.tone);v.sunDisc.value.set(tint.r,tint.g,tint.b,b.size);v.sunAt.value.set(disc.x,disc.y,disc.z,b.sun);v.moonAt.value.set(moon.x,moon.y,moon.z,b.moon)
  const phase=moonPhase(time,net.epoch);v.moonLook.value.set(Math.sin(phase),Math.cos(phase),0)
  scene.fog.color.setHex(s.fog)
  // B1207, B1208: the fill from this sky and the ground below, and the environment map of it on the better tiers
  // (skylight.js); a room keeps its own fill, a lit room in a house as far as its light reaches.
  const air={day,dusk:afterglow(minutes)*(1-lit),cloud:today.cloud,flash:today.flash,snow:today.snow,game:room,lit:room?1:lit,way,disc,sun:sun.color.getHex(),power:sun.intensity,eye:p}
  skylit(sky,air);wallLit(air,skyStats.tier,camera.position) // B1204: and the sunlit walls' on the street beside them
  cloudUniforms.cloudTop.value.setHex(tone.top);cloudUniforms.cloudSide.value.setHex(tone.side);cloudUniforms.cloudUnder.value.setHex(tone.under);cloudUniforms.cloudRim.value.setHex(tone.rim)
  cloudUniforms.cloudLight.value.set(way.x,way.y,way.z,tone.shade*(room?1:lightShare(minutes)))
  const kind=p.ride||p.seat?.type,riding=aboard()
  // B943: out of the ride the player faces where they looked, so the camera stays put behind them.
  if(rode.on&&!riding&&!p.ride){p.a=rode.yaw;G.vehicleLook=0;rode.e=1}
  rode.on=riding;rode.e=riding?0:settle(rode.e,dt)
  const at=feet.pose(p)
  // B1128-B1130: the chase camera of the vehicle you drive (ride-camera.js).
  const chase=p.ride&&!riding?G.rideCam:null
  // B1118: in a sliding vehicle the view turns towards where it is going (look-ahead.js).
  const yaw=at.a+(kind||riding?G.vehicleLook:0)+(chase?.yaw||0)+(chase?G.lookAhead?.yaw||0:0)
  const dx=Math.sin(yaw),dz=Math.cos(yaw)
  G.zoom+=((aiming()?1:0)-G.zoom)*(1-Math.exp(-dt*12))
  if(G.zoom<.001)G.zoom=0
  // B1117: the view widens with the driver's speed (lean.js), except while aiming.
  // B1126: running widens it a little (camera-modes.js).
  const fov=copter.flying?68:59+((G.rush||0)+(G.camMode?.fov||0))*(1-G.zoom)+(sightFov()-59)*G.zoom+(G.cab?.wide||0) // B2114: backing a lorry, both mirrors are in the picture
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  // A passenger watches the bus or tram from behind and above, outside the body.
  let d=G.passenger?13+G.passenger.k.length*(G.passenger.k.sections-1)/2:enclosed(kind)?7.7+bulk(kind):3.79+((gun().scope?.25:zoomed.distance)-3.79)*G.zoom
  if(onHorse(kind))d+=1.5 // B1800: the rider sits higher and the horse is longer than a bicycle
  d+=(G.camMode?.d||0)*(1-G.zoom) // B1126, B1116: further back running and at speed
  d*=pull(G.pitch) // B1471
  d*=1+(viewZoom(kind||G.passenger?'ride':'foot',dt)-1)*(1-G.zoom) // B1780: the wheel's nearer or further, not while aiming
  if(chase)d+=chase.back
  let height=at.y+(G.passenger?3.6:enclosed(kind)?1.65+bulk(kind)*.14:onHorse(kind)?2.35:1.63)+(G.camMode?.h||0)*(1-G.zoom)
  if(riding){rode.yaw=wrap(yaw);rode.d=d;rode.h=height-at.y}
  else if(rode.e){d=blend(d,rode.d,rode.e);height=blend(height,at.y+rode.h,rode.e)}
  // On foot the character stands on the left third and the crosshair stays clear.
  // A wall on the right holds the camera in at once. It eases back out.
  const full=G.passenger||enclosed(kind)?0:kind?.135:frameShoulder(camera.fov,camera.aspect)
  // B1385: only the walls the camera could meet on its way out, not every house in nine tiles at each step.
  // B1120, B1121: on foot also the cars, buses and trailers around, so the camera does not go into a bus beside you.
  let close=nearby(G.walls,at.x,at.z,d*1.1+.5)
  if(live(w))close=close.filter(b=>!b.rail) // B2074: over a terrace's glass rail
  if(!kind&&G.footCars?.length)close.push(...nearby(G.footCars,at.x,at.z,d*1.1+.5))
  // B1123, B1124: on foot, over the shoulder the player chose, or the other one while a wall is in the way.
  let side=1
  if(!kind&&full){
    const want=full*d,room=s=>measureRoom(at,yaw,want,height,close,s)/want
    side=G.shoulderUsed=pick(shoulderSide(),room(1),room(-1),G.shoulderUsed??shoulderSide())
  }
  shoulder+=(full*side+(!kind&&full?G.lookAhead?.pan||0:0)-shoulder)*(1-Math.exp(-dt*6)) // B1118: a sidestep leads
  const lean=Math.sign(shoulder)||1
  shoulder=lean*Math.min(Math.abs(shoulder),measureRoom(at,yaw,Math.abs(shoulder)*d,height,close,lean)/d)
  const vx=dx+dz*shoulder,vz=dz-dx*shoulder
  let blocked=false
  const rising=Math.tan(G.pitch)
  for(let u=.25;u<d&&!blocked;u+=.16){
    const X=at.x+vx*u,Z=at.z+vz*u,H=height+u*rising
    for(let i=0;i<close.length;i++){
      const b=close[i]
      if(b.h>H&&!(b.ship&&b.base>H)&&inside(b,X,Z,.16)&&roof(b,X,Z)>H){d=Math.max(.24,u-.18);blocked=true;break}
    }
  }
  // B1115: pulled in at once by a wall, slid back out once clear (not while aiming, which has its own ease).
  d=arm.d=G.zoom>.01||riding?d:reach(arm.d,d,blocked,dt)
  const liftOf=G.indoor||w.game||G.tower // B2378: or on a lighthouse's stair
  if(liftOf?.arm)d=arm.d=Math.min(d,liftOf.arm(at,vx,vz)) // B1968: inside the lift with the player
  let y=Math.max(at.y+.44,height+d*Math.tan(G.pitch))
  // A passenger looking up from a hillside street keeps the camera above the ground.
  if(riding)y=Math.max(y,floor(at.x+vx*d,at.z+vz*d)+.5)
  const top=!w.game&&ceiling(at.y)
  if(top&&inside(solid(0,0,14,36,0,-Math.PI/4),at.x+vx*d,at.z+vz*d))y=Math.min(y,top.eye)
  if(G.indoor&&G.indoor.lit>.5)y=Math.min(y,G.indoor.y0+G.indoor.h-.3) // under the room's ceiling
  // B1751: under a house over the street, the camera stays below its ceiling all the way out.
  let lid=w.game&&w.lid?w.lid.y-.3:Infinity // B2147: and under a room's own
  if(!G.indoor)for(const b of G.lids||[])if(b.base>at.y+.7&&b.base<y+.4&&at.x>b.minX-d-1&&at.x<b.maxX+d+1&&at.z>b.minZ-d-1&&at.z<b.maxZ+d+1)
    for(let u=0;u<=d;u+=.5)if(inside(b,at.x+vx*u,at.z+vz*u,.3)){lid=Math.min(lid,b.base-.4);break}
  y=Math.max(at.y+.44,Math.min(y,lid))
  if(G.indoor?.within)y=G.indoor.within(at.x+vx*d,at.z+vz*d,y) // B1968: over the steps behind, under those above
  camera.position.set(at.x+vx*d,y,at.z+vz*d)
  // B1114: the camera follows a soft anchor: up and down gently, sideways on foot only a touch behind.
  const k=skiing(p.ride)?follow.ski:kind?follow.ride:follow.walk,steadyAim=1-G.zoom
  if(!anchor.set||riding||G.passenger||Math.hypot(at.x-anchor.x,at.y-anchor.y,at.z-anchor.z)>follow.snap){Object.assign(anchor,{x:at.x,y:at.y,z:at.z,vx:0,vy:0,vz:0,set:true})}
  else{
    if(liftOf?.carries){anchor.y=at.y;anchor.vy=0} // B1968: in a lift
    ;[anchor.y,anchor.vy]=spring(anchor.y,anchor.vy,at.y,k.up,dt)
    if(k.side){;[anchor.x,anchor.vx]=spring(anchor.x,anchor.vx,at.x,k.side,dt);[anchor.z,anchor.vz]=spring(anchor.z,anchor.vz,at.z,k.side,dt)}
    else{anchor.x=at.x;anchor.z=at.z;anchor.vx=anchor.vz=0}
    const ox=anchor.x-at.x,oz=anchor.z-at.z,o=Math.hypot(ox,oz),cap=o>follow.cap?follow.cap/o:1
    camera.position.x+=ox*cap*steadyAim;camera.position.z+=oz*cap*steadyAim
    camera.position.y=Math.max(at.y+.44,camera.position.y+(anchor.y-at.y)*steadyAim)
    if(top||G.indoor||lid<Infinity)camera.position.y=Math.min(camera.position.y,y) // never up through a ceiling
  }
  // B1121: not into the hillside behind you; a ground far above the feet is a bridge deck, which the camera keeps under.
  if(!w.game&&!G.indoor&&!riding&&!p.deck){const c=camera.position,g=floor(c.x,c.z,at.y+1);if(aboveGround(g,at.y,c.y))c.y=g+clearance}
  camera.rotation.set(-G.pitch+(chase?G.lookAhead?.lift||0:0),yaw,0,'YXZ') // B1118: more road ahead at speed
  if(chase){camera.position.x+=Math.cos(yaw)*chase.x;camera.position.z-=Math.sin(yaw)*chase.x;camera.position.y+=chase.y;camera.rotation.z=levelHorizon()?0:chase.roll} // B1131
  if(copter.flying){copter.view(camera);d=2}
  if(G.shake>.01){
    const jolt=G.shake*shakeAmount() // B1133: the settings' shake setting
    const n=wobble(G.elapsed,shook??=phases()) // B1636: smooth in time, alike at any frame rate
    camera.position.x+=n.x*jolt;camera.position.y+=n.y*jolt*.6
    G.shake*=Math.exp(-dt*2.4)
  }else{G.shake=0;shook=null}
  // firstPerson rooms: eyes at 1.6 m, tilted so the cross meets the 1.25 m shot line about 12 m ahead.
  // B1134: the same on foot after the , key (first-person.js); in a vehicle the camera sits on its bonnet.
  const first=firstPerson()&&allowed({passenger:!!G.passenger||riding,seated:!!p.seat,drone:copter.flying,bino:!!G.bino})
  if((w.game?.manifest.firstPerson||first&&!kind)&&!p.ride){d=0;camera.position.set(p.x,p.y+eyes,p.z);camera.rotation.set(-Math.atan(G.pitch-.126)-.029,yaw,0,'YXZ')}
  else if(first&&p.ride&&G.cab?.look(camera))d=0 // B2114: a lorry has an inside (cab.js)
  else if(first&&p.ride){
    const b=bonnet(kind,enclosed(kind),bulk(kind)),look=at.a+G.vehicleLook
    d=0;camera.position.set(at.x-Math.sin(at.a)*b.ahead,at.y+b.up,at.z-Math.cos(at.a)*b.ahead);camera.rotation.set(-Math.atan(G.pitch-.126)*.7-.08,look,0,'YXZ')
  }
  // A room may take over the camera, as the apartment's design view does.
  const taken=w.game?.view?.(camera);if(taken)d=taken==='close'?0:2 // B2082: 'close': one's own figure would stand before it
  G.aimSide=kind?0:shoulder*d
  G.sight.drop=Math.tan(-camera.rotation.x);G.sight.y=camera.position.y-G.sight.drop*d
  drawCross()
  actors.get('me').visible=(d>1.03||first&&!!p.ride||!!G.heli)&&!G.passenger // B1134: the car stays in the bonnet view; B2344: a helicopter on the ground, whose own walls stop this arm, too
}
// B1380: the driver's view goes back behind the vehicle only after it has been left alone for a while.
onFrame(110,dt=>{
  if(looking())G.lookedAt=G.elapsed
  if(!G.bino&&!aboard())G.vehicleLook=back(G.vehicleLook,G.elapsed-(G.lookedAt??-9),dt)
})
onFrame(500,dt=>view(G.minutes,dt))
testApi({rideLook:{get look(){return G.vehicleLook},get aboard(){return aboard()},get passenger(){return G.passenger},
  board(v){G.passenger=v;v.rider=true;v.boarded=v.next},alight(){if(G.passenger)G.passenger.rider=false;G.passenger=null}}})
