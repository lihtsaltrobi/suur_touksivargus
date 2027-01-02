// B1716: the night as pools of light in darkness (light-rules.js deep, night-rules.js POOL, lamp-rules.js HEAD).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {deep,moonlight,nightFill,NIGHT} from '../public/light-rules.js'
import {strength} from '../public/skylight-rules.js'
import {daylightAt} from '../public/clock.js'
import {settle,usual} from '../public/exposure-rules.js'
import {POOL,poolLevel,poolSize,GLOW,glowLevel,FRONT,CROWD,crowd,alone,twinOf,firstOf,lampsOut,lampLevel} from '../public/night-rules.js'
import {HEAD,HEAD_NEAR,headLeast,nearGlow,headGlow,glare,TAIL,tailSize,behindGlow,BEHIND,FRONT_GLOW,BEAM,beamGain,beamLevel,spots} from '../public/lamp-rules.js'
import {FIGURE} from '../public/car-shine-rules.js'
import {carLight,setLight} from '../public/car-shine.js'
import {paint,skinPaint} from '../public/weld.js'
import {painted} from '../public/prims-art.js'

const day=(h,m=0)=>daylightAt(h*60+m),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' '+b)
test('the day and the dusk keep their light; the deep night comes in without a jump and stays till four',()=>{
  for(const m of [[5,0],[6,0],[13,0],[19,30],[20,30],[21,0]])for(const v of [1-deep(day(...m)),moonlight(day(...m)),nightFill(day(...m))])near(v,1)
  for(const m of [[22,0],[23,0],[0,0],[3,59]])assert.ok(deep(day(...m))>.999)
  let last=0;for(let m=1260;m<=1320;m++){const v=deep(daylightAt(m));assert.ok(v>=last&&v-last<.05,String(m));last=v}
  // About a third of the day's fill, where it used to be nearly half, and enough to tell lawn, kerb and asphalt apart.
  const share=strength({day:0})/strength({day:1});assert.ok(share>.25&&share<.4,String(share))
  assert.equal(strength({day:0,cloud:1}),strength({day:0}),'an overcast night is no darker')
  assert.ok(NIGHT.moon<1&&moonlight(0)===NIGHT.moon&&strength({day:0,game:true})>strength({day:0})*1.3,'the rooms keep theirs')
})
test('the eye no longer brightens a night street, only one with no light near; rooms and tunnels as before',()=>{
  for(const l of [.09,.15,.25,.34])assert.equal(settle(l,1),1,String(l))
  assert.ok(settle(.04,1)>1.2&&settle(.2,0)>1.25)
  assert.ok(settle(.2,.5)<settle(.2,0)&&settle(.2,.5)>1)
  assert.equal(settle(.9,1),settle(.9)) // the glare as before
  assert.ok(usual.night<usual.from)
})
test('a lamp\'s pool is stronger and wider in the deep night, less so on snow, and as it was at dusk',()=>{
  assert.equal(poolLevel(0,0),POOL.level);assert.equal(poolSize(0),15)
  assert.ok(poolLevel(0,1)>poolLevel(0,0)*1.5&&poolSize(1)>poolSize(0))
  assert.ok(poolLevel(1,1)<.42,'snow does not burn out')
  assert.equal(glowLevel(.5,0),.5*GLOW.dusk);assert.ok(glowLevel(1,1)>=.1&&glowLevel(1,1)<=.14,'a dim band over the roofs, no orange sky')
  assert.ok(poolSize(1,1)>poolSize(1)&&poolSize(0,1)===15,'wider over a wide street, at night only')
  assert.ok(FRONT.most+56*2<=160,'room for every pool twice')
  assert.match(readFileSync(new URL('../public/night.js',import.meta.url),'utf8'),/pools=160,/)
})
test('lamps close together do not burn a spot between them: a pair lays two layers, not four',()=>{
  assert.equal(alone([]),1);assert.equal(alone([CROWD]),1);assert.equal(alone([0]),.5)
  assert.equal(crowd(),CROWD);assert.ok(crowd(1)>34&&alone([34],crowd(1))>.95&&twinOf(alone([15,15],crowd(1)))===0,'wide pools reach further, and the next lamp of the row is no crowd')
  assert.ok(alone([6])>alone([3])&&alone([3,3])<alone([3]))
  assert.equal(twinOf(1),1);assert.equal(twinOf(.5),0);assert.equal(firstOf(.5),1);assert.ok(firstOf(1/3)<.7)
})
test('two headlights stay two lamps: at night the glow is smaller than the gap between them out to 40 m',()=>{
  const width=(night,dark,d)=>{const h=headGlow(night,dark);return h.size*(1+d*h.grow)}
  for(const kind of ['Car','Sport','Saloon','Van','Patrol'])assert.ok(width(1,1,40)<spots[kind].front[0]*2,kind)
  assert.ok(width(1,0,40)>spots.Car.front[0]*2,'which it was not')
  const dusk=headGlow(.5,0);near(dusk.size,.5+.75*.5);near(dusk.grow,.018);near(dusk.level,1)
  assert.equal(HEAD.grow,.018)
  // The beam on the road gains in the dark, and stays under one doubling.
  assert.equal(beamGain(0),1);assert.ok(beamLevel(BEAM.level)*beamGain(1)<1&&beamGain(1,1)<beamGain(1,0))
})
test('people and cars keep a little light of their own at night only',()=>{
  setLight(1,0);near(carLight.carFigure.value.w,FIGURE.flat);assert.ok(FIGURE.flat>0&&FIGURE.flat<.1&&FIGURE.rim[2]>FIGURE.rim[0])
  for(const d of [1,.5]){setLight(1-d,d);assert.deepEqual(carLight.carFigure.value.toArray(),[0,0,0,0])}
})
test('the player and the officers on foot have the walkers\' light, in the walkers\' program; ships and trains do not',()=>{
  const read=m=>{const s={uniforms:{},vertexShader:'#include <common>\n#include <color_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <emissivemap_fragment>'};m.onBeforeCompile(s);return s}
  assert.equal(skinPaint.customProgramCacheKey(),painted.customProgramCacheKey())
  assert.equal(read(skinPaint).fragmentShader,read(painted).fragmentShader)
  assert.equal(read(skinPaint).uniforms.carFigure,carLight.carFigure)
  assert.notEqual(paint.customProgramCacheKey(),painted.customProgramCacheKey())
  assert.ok(FIGURE.paint>FIGURE.soft,'a black roof keeps its colour')
})
test('B1837: the street lamps are left out only at minutes when none of them can be lit',()=>{
  let skipped=0
  for(let m=0;m<1440;m+=.5)if(lampsOut(m)){skipped++;for(let i=0;i<=40;i++)assert.equal(lampLevel(m,i/40),0,m+' '+i)}
  assert.ok(skipped>1600);assert.equal(lampsOut(1206),false);assert.equal(lampsOut(320),false);assert.ok(lampsOut(720+1440)&&lampsOut(720-1440))
})

test('B1318: close by a headlight\'s glow stays on the lamp, not over the car\'s own bonnet; far off it is as it was',()=>{
  assert.equal(nearGlow(0),headLeast);assert.equal(nearGlow(HEAD_NEAR[0]),headLeast)
  assert.equal(nearGlow(HEAD_NEAR[1]),1);assert.equal(nearGlow(200),1)
  for(let d=0;d<60;d++)assert.ok(nearGlow(d+1)>=nearGlow(d))
  // At dusk, seen from 6 m: under 60 cm across (it was 1.4 m, over half the car's width).
  const h=headGlow(1,0);assert.ok(h.size*(1+6*h.grow)*nearGlow(6)<.6)
})

// rob (26.12): the lamps' glow was an even disc with an edge. The picture holds what the screen shows (sRGB).
test('a lamp glows from a small burnt-out middle and is gone long before the edge',()=>{
  assert.equal(glare(0),1);assert.ok(glare(.05)>.95)
  for(let r=.1;r<1;r+=.02)assert.ok(glare(r+.02)<=glare(r)+1e-9)
  assert.ok(glare(.3)<.25,'no disc');assert.ok(glare(.6)<.04);assert.ok(glare(.95)<.002,'no edge');assert.equal(glare(1),0)
})
test('B2452: what shines behind is the glass: close by its glow is no wider than a lens and faint, braking is no ball',()=>{
  for(const on of [false,true])for(const d of [3,6,10])assert.ok(tailSize(on,1)*(1+d*HEAD.grow)<.36,on+' '+d)
  assert.ok(tailSize(true,1)<tailSize(false,1)*1.3);assert.ok(FRONT_GLOW>1)
  assert.equal(behindGlow(0),BEHIND.least);assert.ok(behindGlow(10)<.25);assert.equal(behindGlow(80),1)
  for(let d=0;d<90;d++)assert.ok(behindGlow(d+1)>=behindGlow(d))
})
