// B1244: wet streets, roofs and wall feet (wet-rules.js, wet.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {LOOK,GROUPS,SPREAD,SOFT,FADE,SPLASH,LOOSE,spot,local,glossFade,splash,gates,look,pool,glsl,MOON,calm} from '../public/wet-rules.js'
import {wetness} from '../public/grip-rules.js'
import {wetted,wet} from '../public/wet.js'

test('B1244 in full rain every spot is soaked, when dry none is',()=>{
  for(const s of [0,.3,.7,1]){
    assert.equal(local(1,s),1)
    assert.equal(local(0,s),0)
  }
  assert.ok(SPREAD+SOFT<=1+1e-9,'the last spot to soak is soaked at wetness 1')
})
test('B1244 high and sunlit spots dry first, gutters and shade last',()=>{
  const high=spot(1,1),low=spot(0,0),shade=spot(1,0),gutter=spot(1,1,1)
  assert.ok(high>shade&&shade>low)
  assert.equal(gutter,0)
  assert.equal(low,0)
  // As the city dries every spot dries, never wets again, and the high sunlit one is always the drier.
  let last={high:1,low:1}
  for(let w=1;w>=0;w-=.05){
    const now={high:local(w,high),low:local(w,gutter)}
    assert.ok(now.high<=last.high+1e-9&&now.low<=last.low+1e-9)
    assert.ok(now.high<=now.low+1e-9)
    last=now
  }
  // Half way, the high spots are dry and the gutters still wet.
  assert.ok(local(.5,high)<.05&&local(.5,gutter)>.9)
})
test('B1244 the streets dry over a couple of minutes after the shower, by the shared weather',()=>{
  // The first storm of the cycle stops raining at about 245 s (weather.js); spring is the plain cycle.
  const dryAt=s=>{for(let t=240;t<900;t+=1)if(local(wetness(t,'spring'),s)<.05)return t;return Infinity}
  assert.ok(local(wetness(200,'spring'),spot(1,1))>.95,'soaked in the rain')
  const first=dryAt(spot(1,1)),middle=dryAt(spot(.5,0)),last=dryAt(spot(0,0,1))
  assert.ok(first<middle&&middle<last,`${first} ${middle} ${last}`)
  assert.ok(first-245<60,'the high sunlit spots within a minute')
  assert.ok(last-245>90&&last-245<240,'the gutters after some two to four minutes')
  // The same moment gives the same answer everywhere: it is the shared clock.
  assert.equal(wetness(300,'spring'),wetness(300,'spring'))
})
test('B1244 gloss fades with distance, the darkening does not',()=>{
  assert.equal(glossFade(0),1)
  assert.equal(glossFade(FADE.near),1)
  assert.equal(glossFade(FADE.far),0)
  assert.ok(glossFade(100)<1&&glossFade(100)>0)
  const near=look('road',1,{d:5}),far=look('road',1,{d:400})
  assert.ok(Math.abs(near.rough-LOOK.road.rough)<1e-9)
  assert.equal(far.rough,1,'far off the road keeps its dry roughness')
  assert.equal(near.colour,far.colour)
  assert.ok(near.colour<.7)
  assert.equal(near.sheen,far.sheen)
})
test('B1244 each surface darkens and shines by its own amount, a dry one not at all',()=>{
  for(const g of GROUPS){
    const dry=look(g,0),soaked=look(g,1)
    assert.deepEqual(dry,{colour:1,rough:1,sheen:0})
    assert.ok(soaked.colour<1&&soaked.rough<1&&soaked.sheen>0,g)
  }
  assert.ok(look('road',1).sheen>look('walk',1).sheen&&look('walk',1).sheen>look('wall',1).sheen)
  assert.ok(look('road',1).rough<look('wall',1).rough)
  // Gravel and dirt darken as much but hardly shine.
  const loose=look('walk',1,{loose:true})
  assert.equal(loose.colour,look('walk',1).colour)
  assert.ok(Math.abs(loose.sheen-LOOK.walk.sheen*LOOSE)<1e-9)
  // A material already smoother than the wet look keeps its own roughness.
  assert.equal(look('wall',1,{r:.25}).rough,.25)
})
test('B1244 only the splash zone at a wall\'s foot gets wet',()=>{
  assert.equal(splash(0),1)
  assert.equal(splash(SPLASH.low*.9),1)
  assert.equal(splash(1.3),0)
  assert.equal(splash(-1),0)
  assert.ok(splash(.7,0)<splash(.7,1),'the top edge wanders')
})
test('B1244 winter keeps its snow and slush: nothing darkens, only the carriageway shines',()=>{
  const w=gates('winter')
  for(const g of GROUPS)assert.equal(w.dark[g],0)
  assert.ok(w.gloss.road>0&&w.gloss.road<1)
  assert.equal(w.gloss.walk,0);assert.equal(w.gloss.roof,0);assert.equal(w.gloss.wall,0)
  assert.equal(look('roof',1,{season:'winter'}).colour,1)
  for(const s of ['spring','summer','autumn'])for(const g of GROUPS){assert.equal(gates(s).dark[g],1);assert.equal(gates(s).gloss[g],1)}
})
test('B1244, B2447: the lamp pools are longer and dimmer on a wet road',()=>{
  assert.deepEqual(pool(0),{boost:1,stretch:1,shift:0})
  const p=pool(1)
  assert.ok(p.boost<.6&&p.stretch>1.3&&p.shift>0,'B2447: a wet road is no brighter for the pool')
  // B1641: a light pool, not a smear: at most half as bright again and half as long again in full rain.
  assert.ok(p.boost>=.4&&p.stretch<=1.5)
  assert.ok(pool(.5).boost>p.boost);assert.ok(pool(1,1).stretch<1.1&&pool(1,1).boost===p.boost,'B1716: hardly stretched in the deep night')
})
test('B1244 the shader carries the same numbers and functions',()=>{
  for(const fn of ['wetNoise','wetSpot','wetLocal','wetGlossFade','wetSplash'])assert.match(glsl,new RegExp('float '+fn+'\\('))
  assert.ok(glsl.includes(SPREAD.toFixed(4))&&glsl.includes(SOFT.toFixed(4))&&glsl.includes(FADE.far.toFixed(4)))
  assert.ok(glsl.includes(`wetDarkK=vec4(${GROUPS.map(g=>LOOK[g].dark.toFixed(4)).join(',')})`))
})
test('B1244 the shader patch chains the material\'s own and keeps its program key apart',()=>{
  let ran=0
  const m={onBeforeCompile(){ran++},customProgramCacheKey:()=>'own'}
  wetted(m,'road')
  const s={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <roughnessmap_fragment>\n#include <emissivemap_fragment>'}
  m.onBeforeCompile(s)
  assert.equal(ran,1)
  assert.equal(m.customProgramCacheKey(),'b1249roadown')
  assert.equal(s.uniforms.uWet,wet.state)
  assert.equal(s.uniforms.uWetSky,wet.sky)
  assert.match(s.fragmentShader,/roughnessFactor=mix/)
  assert.match(s.fragmentShader,/vSlush/)
  assert.match(s.fragmentShader,/totalEmissiveRadiance\+=wetMirror\*wetSheen/)
  assert.match(s.fragmentShader,/mix\(uWetSky,uWetZenith/) // B1262: the sky by the mirrored ray's height
  assert.equal(s.uniforms.uWetBuilt,wet.built)
  assert.match(s.vertexShader,/vWetFoot=vec2\(0\.\)/)
  // A wall with grime.js's attribute knows its foot.
  const b={onBeforeCompile(sh){sh.vertexShader='attribute vec2 grime;\n'+sh.vertexShader},customProgramCacheKey:()=>'w'}
  wetted(b,'building')
  const t={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <roughnessmap_fragment>\n#include <emissivemap_fragment>'}
  b.onBeforeCompile(t)
  assert.match(t.vertexShader,/vWetFoot=vec2\(grime\.x/)
  assert.match(t.fragmentShader,/wetSplash\(vWetAt\.y-vWetFoot\.x/)
  assert.equal(b.customProgramCacheKey(),'b1249buildingw')
})
test('B1244 the shared street, wall and roof materials are wetted, no new ones',()=>{
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(src('road-mesh.js'),/roadPaint=wetted\(snowy\(/)
  assert.match(src('facades.js'),/wetted\(grimy\(own\),'building'\)/)
  assert.match(src('facade-kits.js'),/wetted\(grimy\(m\),'building'\)/)
  assert.equal((src('oldtown.js').match(/wetted\(/g)||[]).length,3)
  assert.equal((src('townhouse.js').match(/wetted\(/g)||[]).length,2)
})
test('B1742 the moon burns no white patch into a wet road; by day the sun still glints',()=>{
  assert.equal(calm(1),0)
  assert.ok(Math.abs(calm(0)-MOON)<1e-9&&Math.abs(calm(.5)-MOON)<1e-9)
  for(let d=0;d<1;d+=.1)assert.ok(calm(d)>=calm(d+.1))
  // B1206: under an overcast sky the sun lights no path of glare on the wet ground, a few clouds hardly change it.
  assert.equal(calm(1,1),1);assert.ok(calm(1,.88)>.95&&calm(1,.1)<.15);assert.equal(calm(0,0),MOON)
  // A highlight's peak falls with the fourth power of the roughness: under a fiftieth of the soaked road's.
  assert.ok((LOOK.road.rough/MOON)**4<.02)
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(src('wet.js'),/skyEnvCalm=\(min\(roughnessFactor,max\(wetRough,uWetCalm\)\)-wetRough\)\*wetFar/)
  assert.match(src('puddle.js'),/wet\.calm\.value=calm\(daylightAt\(G\.minutes\),overcastAt\(today\.cloud\)\)/)
})

test('B2432: the streets darken and dry by and by, high spots first, puddles last, without a jump', async () => {
  const {soak,DRIES,local}=await import('../public/wet-rules.js'),{wetness,dry}=await import('../public/puddle-rules.js')
  const rain=s=>({rain:s>=900&&s<1100?.55:0,cloud:0}),at=s=>soak(s,'summer',rain)
  assert.equal(at(899),0);assert.ok(at(908)>.1&&at(908)<.6,'darkens by and by '+at(908));assert.equal(at(960),1)
  let last=at(1099);for(let s=1100;s<1400;s+=.25){const w=at(s);assert.ok(w<=last+1e-9&&last-w<.004,'jump at '+s);last=w}
  const half=at(1100+DRIES*.35);assert.ok(local(half,.9)<.6&&local(half,0)===1,'the crown of the road is drying, the gutter is not')
  assert.equal(at(1100+DRIES+6),0);assert.ok(DRIES<dry&&wetness(1100+DRIES+6,'summer',rain)>.2,'the puddles are still there')
  const grey=s=>({rain:0,cloud:1,...(s>=900&&s<1100?{rain:.55}:{})});assert.ok(soak(1200,'summer',grey)>at(1200)+.05,'slower under clouds')
  assert.ok(soak(500,'winter',rain)>.25)
})
