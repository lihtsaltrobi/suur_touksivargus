// B1262 (M202): lights mirrored in the wet road (wet-reflect-rules.js, wet-reflect.js, wet.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {LOBE,RIPPLE,EDGE,REACH,FADE,CAP,F0,STREET,DAY,daylit,mirror,fresnel,lobe,streak,worth,pick,facing,walled,glsl} from '../public/wet-reflect-rules.js'

const near=(a,b,e=1e-9)=>Math.abs(a-b)<=e
test('B1262 the mirror point is where the line to the light\'s image under the road meets the road',()=>{
  // Camera 3 m over the road, a lamp 6 m high 30 m off along +x: a third of the way.
  const m=mirror(0,3,0,30,6,0,0)
  assert.ok(near(m.k,1/3)&&near(m.x,10)&&near(m.z,0)&&near(m.d,10)&&near(m.D,30))
  // Seen from the mirror point the camera and the light are at the same angle over the road (a mirror).
  assert.ok(near(Math.atan2(m.hc,m.d),Math.atan2(m.hs,m.D-m.d)))
  // On a road 2 m up (ground height), off the axis.
  const q=mirror(5,7,5,5+12,5+2,5+16,2)
  assert.ok(near(Math.atan2(q.hc,q.d),Math.atan2(q.hs,q.D-q.d)))
  assert.ok(near((q.x-5)/(q.z-5),12/16))
  // A low lamp's mirror is close to it, a high one's close to the camera.
  assert.ok(mirror(0,3,0,30,.7,0,0).d>mirror(0,3,0,30,8,0,0).d)
  // Nothing under the road or on it.
  assert.equal(mirror(0,3,0,30,0,0,0),null)
  assert.equal(mirror(0,-1,0,30,6,0,0),null)
})
test('B1262 a streak runs from near the camera to the light\'s foot at most, drawn out towards the viewer',()=>{
  const m=mirror(0,3,0,40,6,0,0),s=streak(m,1)
  assert.ok(s.near<m.d&&m.d<s.far&&s.far<=m.D+1e-9)
  // Longer towards the viewer than the cone alone, and the far part longer than the near one at a grazing look.
  assert.ok(s.far-m.d>m.d-s.near)
  assert.ok(s.far-s.near>3*s.width,'far longer than wide')
  // Its ends are EDGE cones from the mirror ray.
  assert.ok(near(Math.atan2(3,s.near)-s.a,EDGE*LOBE,1e-9))
  // A light far down the road lays a streak that reaches its foot.
  const far=streak(mirror(0,3,0,100,1,0,0),1)
  assert.ok(near(far.far,100))
  // A higher light from the same place is mirrored nearer and its streak is shorter on the ground.
  const low=streak(mirror(0,3,0,40,1,0,0),1),high=streak(mirror(0,3,0,40,9,0,0),1)
  assert.ok(high.at<low.at&&high.far-high.near<low.far-low.near)
})
test('B1262 rain roughens the film: a longer, wider streak',()=>{
  const m=mirror(0,3,0,40,6,0,0),dry=streak(m,1,0),rain=streak(m,1,1)
  assert.ok(near(lobe(1),LOBE*(1+RIPPLE)))
  assert.ok(rain.far-rain.near>dry.far-dry.near&&rain.width>dry.width)
})
test('B1262 its strength comes from the wet road and fades with distance',()=>{
  const m=mirror(0,3,0,40,6,0,0)
  assert.equal(streak(m,0),null,'a dry road mirrors nothing')
  assert.ok(near(streak(m,.5).gain,streak(m,1).gain/2),'half as wet, half as strong')
  assert.equal(streak(mirror(0,3,0,REACH+1,6,0,0),1),null,'too far')
  // A light past FADE fades out, to nothing at REACH.
  const at=d=>streak(mirror(0,3,0,d,6,0,0),1)?.gain??0
  assert.ok(at(FADE[0]-5)>at((FADE[0]+FADE[1])/2)&&at((FADE[0]+FADE[1])/2)>0)
  assert.equal(at(REACH),0)
})
test('B1262 by day the streaks are faint, at night full',()=>{
  assert.equal(daylit(0),1)
  assert.ok(near(daylit(1),1-DAY)&&daylit(1)<.3)
  assert.ok(daylit(.5)<1&&daylit(.5)>daylit(1))
})
test('B1262 water reflects far more at a grazing look (Fresnel)',()=>{
  assert.ok(near(fresnel(Math.PI/2),F0))
  assert.ok(near(fresnel(0),1))
  assert.ok(fresnel(.1)>.5&&fresnel(.6)<.1)
  // So the same streak is worth more at a low angle.
  assert.ok(worth(1,1,.1)>worth(1,1,.5))
})
test('B1262 the brightest streaks are kept, at most CAP of them',()=>{
  const list=Array.from({length:CAP+40},(_,i)=>({id:i,worth:(i*37%101)/100}))
  const best=pick(list)
  assert.equal(best.length,CAP)
  for(let i=1;i<best.length;i++)assert.ok(best[i-1].worth>=best[i].worth)
  const dropped=Array.from({length:CAP+40},(_,i)=>(i*37%101)/100).sort((a,b)=>b-a)[CAP]
  assert.ok(best.at(-1).worth>=dropped)
  assert.equal(pick([{worth:1},{worth:2}],5).length,2)
})
test('B1262 a junction light is mirrored only where its face is seen',()=>{
  // A light turned 0 faces +z.
  assert.equal(facing(0,0,10),1)
  assert.equal(facing(0,0,-10),0)
  assert.ok(facing(0,10,0)>0&&facing(0,10,0)<1)
})
test('B1262 by day the wet road mirrors walls across the street and sky along it',()=>{
  // From the middle of a 7 m carriageway, a ray rising 10° across the street meets the wall; along it, the sky.
  const tan=Math.tan(10*Math.PI/180)
  assert.equal(walled(0,3.5,1,tan),1)
  assert.equal(walled(0,3.5,.05,tan),0)
  // A steep ray clears the eaves even across; by the kerb a ray towards it meets the wall sooner than one away.
  assert.equal(walled(0,3.5,1,Math.tan(70*Math.PI/180)),0)
  const t=Math.tan(35*Math.PI/180)
  assert.ok(walled(.9,3.5,1,t)>=walled(.9,3.5,-1,t))
  assert.ok(STREET.wall<1&&STREET.brighter>1)
})
test('B1262 the shaders carry the same numbers',()=>{
  for(const fn of ['reflectLobe','reflectHalf','reflectFresnel'])assert.match(glsl,new RegExp('float '+fn+'\\('))
  assert.ok(glsl.includes(F0.toFixed(4)))
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  const wet=src('wet.js')
  assert.ok(wet.includes('STREET.pave')&&wet.includes('STREET.eaves'),'wet.js walls from the same street')
  // The streaks read the same wet spots as the road and are one instanced mesh.
  const r=src('wet-reflect.js')
  assert.match(r,/wetLocal\(uWet\.x,wetSpot\(wetNoise\(/)
  assert.match(r,/new T\.InstancedMesh\(/)
  assert.equal((r.match(/new T\.InstancedMesh\(/g)||[]).length,1)
  // The street lamps and the vehicles' lamps hand theirs in.
  assert.match(src('night.js'),/glint\(x,y,z,undefined,warm,level\)/)
  assert.match(src('lamps.js'),/glint\(at\.x,at\.y,at\.z,road,color,k\)/)
  assert.match(src('features.js'),/import '\.\/wet-reflect\.js'/)
})
