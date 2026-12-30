// B1207, B1208: the sky's fill and the image-based light (skylight-rules.js, skylight.js).
import * as W from '../public/vendor/three.shaders.min.js' // three.js's own, for its WebGL renderer
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/kit/shaded.js'
import {skylight,strength,mirrorStrength,bounce,facing,envAt,harmonics,irradianceAt,keyOf,needsRegen,REGEN,tierOf,SIZE,SWITCH,
  specular,ENV_CLASS,fakeMirror,wetEnv,patchChunks,envShader,linear,lum,hex,ROOM,FILL,SHAPE} from '../public/skylight-rules.js'
import {skyAt} from '../public/sky-rules.js'
import {daylightAt,sunWay,sunPower,lightShare} from '../public/clock.js'
import {fill,NIGHT,afterglow,moonlight} from '../public/light-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const at=(minutes,o={})=>({day:daylightAt(minutes),way:sunWay(minutes),...o})
const UP={x:0,y:1,z:0},DOWN={x:0,y:-1,z:0}
const chroma=c=>(Math.max(...c)-Math.min(...c))/Math.max(...c)
const near=(a,b,k)=>Math.abs(a-b)<=k*Math.max(Math.abs(a),Math.abs(b))

test('the fill keeps the old strength by the hour, the clouds and the lightning; the night is a little dimmer',()=>{
  const old=(day,cloud=0,flash=0,room=false)=>((.46+(.05+.95*day)*1.18)*(room?1:fill(day)))*(1-.23*cloud)+flash*1.6
  assert.ok(Math.abs(strength({day:1})-old(1))<1e-3)
  assert.ok(Math.abs(strength({day:1,cloud:.8,flash:.5})-old(1,.8,.5))<1e-3)
  assert.ok(Math.abs(strength({day:1,game:true})-old(1,0,0,true))<1e-3) // the rooms keep theirs
  assert.ok(Math.abs(strength({day:0})-old(0)*SHAPE.moon*NIGHT.fill)<1e-3)
  assert.ok(SHAPE.moon<1&&SHAPE.moon>.8)
  for(let m=0;m<1440;m++)assert.ok(Math.abs(strength(at(m+1))-strength(at(m)))<.02,'no jump at minute '+m)
  assert.equal(mirrorStrength({}),1);assert.ok(mirrorStrength({flash:1})>2)
})
test('by day the fill is a pale sky blue as bright as the old one, roofs and walls together',()=>{
  const s=skylight(at(13*60)),sky=s.hemi.sky
  assert.ok(sky[2]>sky[1]&&sky[1]>sky[0],'blue '+hex(sky).toString(16))
  assert.ok(chroma(sky)<.6,'not deep blue '+hex(sky).toString(16))
  assert.ok(near(lum(sky),FILL,.15),'roof '+lum(sky))
  // The calibration: a roof's fill against twice a wall's sky half, weighted by SHAPE.roof, is the old fill.
  const wallSky=facing({...s.fill,ground:[0,0,0]},{x:1,y:0,z:0}).map(v=>v*Math.PI)
  const mean=SHAPE.roof*lum(sky)+(1-SHAPE.roof)*2*lum(wallSky)
  assert.ok(near(mean,FILL,.04),'mean '+mean)
  // The ground's bounce from below is its share of the fill above.
  assert.ok(near(lum(s.hemi.ground),bounce(at(13*60))*FILL,.04))
  // It is the ground's warm grey, not the old lilac.
  const g=s.hemi.ground;assert.ok(g[0]>=g[2],'warm ground '+hex(g).toString(16))
})
test('at dusk the walls facing the sunset are a little warmer than those away from it, the ground barely tinted',()=>{
  const s=skylight(at(20*60+50)),u=s.fill,flat=Math.hypot(u.sun[0],u.sun[2])
  const toward=facing(u,{x:u.sun[0]/flat,y:0,z:u.sun[2]/flat}),away=facing(u,{x:-u.sun[0]/flat,y:0,z:-u.sun[2]/flat})
  assert.ok(toward[0]/toward[2]>away[0]/away[2]*1.005,'warmer toward the sun, faintly')
  assert.ok(lum(toward)>lum(away))
  // B1206: only a faint warm violet on what faces up, from the sky's own colours: the shaded street is neither cold
  // blue nor lilac. The mirrored sky keeps the dome's top.
  const sky=s.hemi.sky;assert.ok(sky[0]>sky[2]&&sky[2]>sky[1]&&chroma(sky)<.3,'faint warm violet top '+hex(sky).toString(16))
  assert.ok(s.env.zenith[2]>s.env.zenith[0]&&u.zenith[0]>s.env.zenith[0])
  assert.ok(lum(s.wall)>lum(sky)*.75)
})
test('the night is a dim moonlit blue, an overcast day flat grey-white, snow bounces more light',()=>{
  const night=skylight(at(60)),sky=night.hemi.sky
  assert.ok(sky[2]>sky[1]&&sky[1]>sky[0]&&chroma(sky)>.15,'moonlit blue '+hex(sky).toString(16))
  assert.ok(strength(at(60))<strength(at(13*60))*.6)
  const grey=skylight(at(13*60,{cloud:1})).hemi.sky
  assert.ok(chroma(grey)<.2,'grey-white '+hex(grey).toString(16));assert.ok(lum(grey)>.5)
  const summer=skylight(at(13*60)),winter=skylight(at(13*60,{snow:true}))
  assert.ok(lum(winter.hemi.ground)>lum(summer.hemi.ground)*1.2)
  assert.ok(chroma(winter.hemi.ground)<chroma(summer.hemi.ground)+.1)
  assert.ok(bounce({day:0,snow:true})>bounce({day:0}))
  assert.ok(bounce({day:1,cloud:1})<bounce({day:1}))
})
test('the probe\'s nine harmonics give the same light as the fill sky from every side',()=>{
  for(const m of [13*60,8*60,20*60+50,60])for(const cloud of [0,.9]){
    const s=skylight(at(m,{cloud}))
    for(const n of [UP,DOWN,{x:1,y:0,z:0},{x:0,y:0,z:-1},{x:.6,y:.8,z:0}]){
      const sh=irradianceAt(s.sh,n),exact=facing(s.fill,n).map(v=>v*Math.PI)
      assert.ok(near(lum(sh),lum(exact),.1),`${m} ${cloud} ${JSON.stringify(n)}: ${lum(sh)} ${lum(exact)}`)
    }
  }
  // A plain two-colour sky (the rooms) is exactly a hemisphere light.
  const u={...skylight(at(13*60)).fill,room:1},sh=harmonics(u)
  assert.ok(near(lum(irradianceAt(sh,UP)),FILL,.05))
  assert.ok(near(lum(irradianceAt(sh,DOWN)),lum(linear(ROOM.ground)),.06))
})
test('the reflected sky is the dome as it is seen, with the ground and the houses darker under it',()=>{
  for(const m of [13*60,20*60+50,60]){
    const s=skylight(at(m)),dome=skyAt({day:daylightAt(m)})
    assert.deepEqual(s.env.horizon,linear(dome.horizon));assert.equal(s.env.gain,1);assert.equal(s.env.sat,1)
    const high=envAt(s.env,{x:0,y:1,z:0}),low=envAt(s.env,{x:1,y:.02,z:0}),under=envAt(s.env,{x:0,y:-1,z:0})
    assert.ok(lum(low)<lum(linear(dome.horizon)),'the houses darken the horizon')
    assert.ok(lum(under)<lum(linear(dome.horizon)))
    assert.ok(lum(high)>0)
  }
  // At night the mirrored sky is as dark as the dome, not as bright as the fill.
  const n=skylight(at(60)),up=envAt(n.env,UP),fillUp=envAt(n.fill,UP)
  assert.ok(lum(up)<lum(fillUp)/5)
})
test('a room keeps the old fill: in the minigames wholly, in a lit room of a house as far as its light reaches',()=>{
  const s=skylight(at(13*60,{lit:1,game:true}))
  for(const [a,b] of [[s.hemi.sky,linear(ROOM.sky)],[s.hemi.ground,linear(ROOM.ground)]])a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-9))
  assert.equal(s.fill.room,1);assert.equal(s.env.room,1)
  const half=skylight(at(23*60,{lit:.5})),out=skylight(at(23*60))
  assert.ok(Math.abs(half.hemi.sky[0]-(out.hemi.sky[0]+linear(ROOM.sky)[0])/2)<1e-9)
})
test('the map and the probe are made again only when the sky changed enough, and not too often',()=>{
  const a=keyOf(at(13*60)),b=keyOf(at(13*60+2))
  assert.equal(needsRegen(null,a),true)
  assert.equal(needsRegen(a,b,10),false) // the noon sky barely moves and has no glow
  assert.equal(needsRegen(a,keyOf(at(13*60,{cloud:.1})),10),true)
  assert.equal(needsRegen(a,keyOf(at(13*60,{cloud:.1})),REGEN.every/2),false)
  assert.equal(needsRegen(a,keyOf(at(13*60,{snow:true})),0),true) // snow or a room comes at once
  assert.equal(needsRegen(a,keyOf(at(13*60,{game:true,lit:1})),0),true)
  // At dusk the glow's side follows the sun every few degrees.
  const d=keyOf(at(20*60+40)),e=keyOf(at(20*60+42))
  assert.ok(d.glow>.01)
  let m=20*60+40,next=d;while(!needsRegen(d,next,10)&&m<20*60+80){m+=.5;next=keyOf(at(m))}
  assert.ok(m<20*60+60,'regenerated within 20 city minutes of dusk')
  assert.equal(needsRegen(d,e,10),Math.abs(d.day-e.day)>REGEN.day||Math.acos(d.sun.reduce((s,v,i)=>s+v*e.sun[i],0))*180/Math.PI>REGEN.sun)
  // Over a whole city day, at most every couple of city minutes on average.
  let last=null,count=0
  for(let t=0;t<1440;t+=.25){const k=keyOf(at(t,{cloud:.3+.3*Math.sin(t/40)}));if(needsRegen(last,k,10)){count++;last=k}}
  assert.ok(count<400,'regens in a day: '+count)
})
test('the tiers: the probe and the map on 0 and 1, the hemisphere alone below; one map size for both',()=>{
  assert.equal(tierOf(0),'ibl');assert.equal(tierOf(1),'ibl')
  for(const q of [2,3,4])assert.equal(tierOf(q),'hemi')
  assert.equal(tierOf(undefined),'ibl')
  assert.ok(SIZE>=32&&SIZE<=128&&Number.isInteger(Math.log2(SIZE)))
  assert.ok(SWITCH>=2)
})
test('the reflections by material class: nothing turns to chrome, matte surfaces keep only a little sheen',()=>{
  assert.equal(specular(0,.2,1),1) // car glass, wet asphalt, paint
  assert.equal(specular(0,.5,1),1)
  assert.ok(specular(0,1,1)<=.35&&specular(0,1,1)>0)
  assert.ok(specular(1,.2,1)<.6&&specular(.2,.2)>.95)
  assert.equal(specular(0,.2,.5),ENV_CLASS.glass)
  for(const m of [0,.3,.6,1])for(const r of [0,.4,.8,1])for(const o of [.2,1])assert.ok(specular(m,r,o)<=1)
  assert.equal(fakeMirror(false),1);assert.ok(fakeMirror(true)<1&&fakeMirror(true)>0)
})
test('the shader chunks: the probe replaces the hemisphere, the map gives no second diffuse fill, gloss by class',()=>{
  const c=patchChunks(W.ShaderChunk)
  assert.match(c.lights_fragment_begin,/#if \( NUM_HEMI_LIGHTS > 0 \) && ! defined\( USE_LIGHT_PROBES \)/)
  assert.ok(!c.lights_fragment_maps.includes('getIBLIrradiance'))
  assert.match(c.lights_fragment_maps,/iblIrradiance \+= irradiance;\s*irradiance = vec3\( 0\.0 \);/)
  assert.match(c.lights_fragment_maps,/getIBLRadiance\( geometryViewDir, geometryNormal, material\.roughness \) \* mix\( 1\.0, 0\.5500, smoothstep\( 0\.3500, 0\.6000, metalnessFactor \) \) \* mix\( 1\.0, 0\.3000/)
  // The same chunks also take csm.js's and cloudshade.js's patches.
  assert.ok(c.lights_fragment_begin.includes('getDirectionalLightInfo( directionalLight, directLight );'))
  assert.throws(()=>patchChunks({lights_fragment_begin:'',lights_fragment_maps:''}))
  // The environment shader does what envAt does.
  for(const s of ['smoothstep( 0.02, -0.06, d.y )','smoothstep( 0.0, envBand.x, d.y )','mix( vec3( l ), c, envSat ) * envGain','smoothstep( -0.02, 0.02, d.y )'])assert.ok(envShader.includes(s),s)
})
test('wired in: view.js lights by it, weather.js no longer dims the sky, the hand-made mirrors step back',()=>{
  const view=read('view.js'),weather=read('weather.js'),sky=read('skylight.js'),wet=read('wet.js'),car=read('car-shine.js'),ao=read('ao.js')
  assert.match(view,/const air=\{day,dusk:afterglow\(minutes\)\*\(1-lit\),cloud:today\.cloud,flash:today\.flash,snow:today\.snow,game:room,lit:room\?1:lit,way,disc,sun:sun\.color\.getHex\(\),power:sun\.intensity,eye:p\}\s+skylit\(sky,air\)/)
  assert.ok(!view.includes('sky.intensity='))
  assert.ok(!weather.includes('sky.intensity='))
  assert.match(sky,/new T\.LightProbe\(\)/);assert.match(sky,/new three\.PMREMGenerator\(renderer\)/)
  assert.match(sky,/scene\.environmentIntensity=mirrorStrength\(at\)/);assert.match(sky,/probe\.intensity=k/)
  assert.match(sky,/T\.forWebGL\(\(\{ShaderChunk:C\}\)=>Object\.assign\(C,patchChunks\(C\)\)\)\s+Object\.assign\(T\.ShaderChunk,patchMaps\(T\.ShaderChunk\)\)/)
  assert.match(wet,/\*uWetMirror;\}/);assert.match(car,/multiplyScalar\(mirrored\.k\)/)
  // ao.js still finds the hemisphere light, which keeps the fill's colours on every tier.
  assert.match(ao,/isHemisphereLight/)
})
test('a soaked road mirrors little of the sky from above by day, the paint a little less than before',()=>{
  assert.ok(wetEnv(1)<=.25&&wetEnv(1)>0);assert.equal(wetEnv(0),1)
  for(let d=0;d<1;d+=.1)assert.ok(wetEnv(d+.1)<=wetEnv(d))
  assert.ok(ENV_CLASS.paint<1&&ENV_CLASS.paint>=.4)
  const c=patchChunks(W.ShaderChunk).lights_fragment_maps
  assert.match(c,/#ifdef SKY_ENV_WET\s*radiance = radiance \* \( 1\.0 - wetStreet\.a \) \+ wetStreet\.rgb;\s*radiance \*= mix\( skyEnvWet, 1\.0, pow\( 1\.0 - saturate\( dot\( geometryNormal, geometryViewDir \) \), 5\.0 \) \);/)
  assert.ok(c.startsWith('#if defined( SKY_ENV_WET ) && defined( STANDARD )\n\tmaterial.roughness = max( material.roughness - skyEnvCalm, 0.0525 );'),'B1742: the mirrored sky stays sharp by night')
  assert.match(c,/#ifdef SKY_ENV_PAINT\s*radiance \*= skyEnvPaint;/)
  const wet=read('wet.js'),car=read('car-shine.js'),sky=read('skylight.js')
  assert.match(wet,/#define SKY_ENV_WET/);assert.match(wet,/skyEnvWet=mix\(1\.,uWetEnv,clamp\(wetGloss,0\.,1\.\)\)/)
  assert.match(car,/#define SKY_ENV_PAINT/);assert.match(car,/float skyEnvPaint=1\.-\$\{\(1-ENV_CLASS\.paint\)/)
  assert.match(sky,/wet\.env\.value=wetEnv\(at\.day\)/)
})
test('B1206: about sunset the sky lights the shaded streets, down to the night by 22:15 and never below it on the way',()=>{
  const fillAt=m=>strength({day:daylightAt(m),dusk:afterglow(m)})
  // Noon, the afternoon and the night are as they were.
  for(const m of [0,3*60,3.7*60,8*60,13*60,19*60,22.25*60,23.5*60])assert.equal(afterglow(m),0,String(m))
  assert.ok(fillAt(21*60)>strength({day:daylightAt(21*60)})*1.7&&fillAt(20.25*60)>strength({day:1})*1.7)
  // What a shaded and an open street get of the sky and of the light in it: no dip where the sun hands over to the moon.
  const ground=m=>fillAt(m)+sunPower(daylightAt(m))*moonlight(daylightAt(m))*lightShare(m)*sunWay(m).y
  const night=ground(23.5*60)
  for(let m=20.5*60;m<=23.5*60;m++){assert.ok(fillAt(m)>=fillAt(23.5*60)-1e-9,'shade at '+m);assert.ok(ground(m)>=night*.95,'open ground at '+m+' '+ground(m))}
  for(let m=0;m<1440;m++){
    assert.ok(Math.abs(fillAt(m+1)-fillAt(m))<.035,'no jump at '+m)
    assert.ok(Math.abs(afterglow(780+m)-afterglow(780-m))<1e-9,'the morning mirrors the evening')
  }
  for(let m=20.75*60;m<22.25*60;m++)assert.ok(fillAt(m+1)<=fillAt(m),'only down at '+m)
  assert.equal(strength({day:.5,dusk:1,game:true}),strength({day:.5,game:true}),'the rooms keep theirs')
})
