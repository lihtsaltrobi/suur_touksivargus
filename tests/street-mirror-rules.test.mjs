import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {shelf,boxHit,shader,BOXES,MOST,REACH,FADE,SIZE,walls,windows} from '../public/street-mirror-rules.js'
import {tierOf} from '../public/skylight-rules.js'
import {vehicle,person,begin,end,street} from '../public/street-mirror.js'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const unit=(x,y,z)=>{const l=Math.hypot(x,y,z);return {x:x/l,y:y/l,z:z/l}}
const car={x:0,y:0,z:-10,h:1.45,c:1,s:0,hw:.9,hl:2.2}
test('B1249: the mirrored ray meets a car where the car is, and the sky over its roof',()=>{
  const from={x:0,y:0,z:0}
  // Its near end is 7.8 m away: a ray that rises 1 m on the way hits it, one that rises 3 m passes over it.
  const hit=boxHit(from,unit(0,1/7.8,-1),car),over=boxHit(from,unit(0,3/7.8,-1),car)
  assert.ok(hit.share>.99&&Math.abs(hit.high-1)<.03,JSON.stringify(hit));assert.equal(over.share,0)
  assert.equal(boxHit(from,unit(0,.1,1),car).share,0,'not behind the point');assert.equal(boxHit(from,unit(1,.1,-1),car).share,0,'not beside it')
  // Turned a quarter the car is as wide as it was long.
  const turned={...car,c:0,s:1};assert.ok(boxHit(from,unit(1.8/9,.05,-1),turned).share>.9&&boxHit(from,unit(1.8/9,.05,-1),car).share<.01)
})
test('B1249: rough asphalt blurs the car up and down, more so the further it is from it, and a puddle does not',()=>{
  const top=(rough,z)=>{let lo=9,hi=0;for(let y=0;y<4;y+=.01){const {share}=boxHit({x:0,y:0,z:0},unit(0,y/(z-2.2),-1),{...car,z:-z},rough);if(share<.9)lo=Math.min(lo,y);if(share>.1)hi=Math.max(hi,y)}return hi-lo}
  assert.ok(top(0,10)<.12,'sharp in a puddle');assert.ok(top(.1,10)>.4&&top(.1,20)>top(.1,10)*1.5)
})
test('B1249: the nearest boxes are kept, and the last of them fade before another takes their place',()=>{
  const s=shelf(3),at=new Float32Array(12),turn=new Float32Array(12),look=new Float32Array(12)
  for(const d of [20,5,30,12,8,41])s.put(d,0,0,1.5,0,1,2,.5,.5,.5,1,d)
  assert.equal(s.fill(at,turn,look),3);assert.deepEqual([at[0],at[4],at[8]],[5,8,12])
  assert.ok(look[3]===1&&Math.abs(look[7]-1)<1e-6&&look[11]>.99,'12 is 8 m nearer than the first left out')
  s.clear();for(const d of [5,19.9,20])s.put(d,0,0,1.5,0,1,2,.5,.5,.5,1,d,2);assert.equal(s.fill(at,turn,look,2),2);assert.ok(look[7]<.01,'about to change places: hardly seen')
  s.clear();s.put(1,0,0,1.5,0,1,2,.5,.5,.5,1,REACH-FADE/2);s.fill(at,turn,look);assert.ok(Math.abs(look[3]-.5)<.01,'and at the end of the reach')
  assert.equal(s.data.length,4*SIZE)
})
test('B1249: only a wet ground on the tiers with the panorama gathers anything',()=>{
  const camera={position:{x:0,y:2,z:0},matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,2,0,1]}}
  const go=(wet,level)=>{begin(camera,wet,level);vehicle('Car',0,0,-9,0,'#ff0000');person(1,0,-5);vehicle('Bus',0,0,40,0,null,12);end();return street.boxes.value}
  street.cityOn.value=1
  assert.equal(go(true,0),2,'what is behind the camera is not mirrored before it');assert.equal(go(false,0),0);assert.equal(go(true,2),0)
  assert.ok(street.boxLook.value[3]<0&&street.boxLook.value[7]>0,'the person, then the car')
  street.cityOn.value=0;assert.equal(go(true,0),0)
  assert.ok(MOST.every((n,q)=>n<=BOXES&&tierOf(q)==='ibl')&&tierOf(MOST.length)==='hemi')
})
test('B1249: the wet ground and the puddles draw the same street, and a puddle has a size again',()=>{
  assert.ok(src('wet.js').includes('streetMirror(vWetAt')&&src('puddle.js').includes('streetMirror( vPuddleAt'))
  assert.match(src('skylight-rules.js'),/1\.0 - wetStreet\.a/);assert.ok(shader.includes('if(cityOn<=0.)return vec4(0.);'))
  // Since B1610 its scale stood behind a comment, and every puddle was a point.
  assert.ok(src('puddle.js').split('\n').some(l=>/scale\.set\(h\.rx/.test(l.split('//')[0])))
})
test('B1249: at night the mirrored walls dim and the windows go out with the real ones',()=>{
  assert.equal(walls(1),1);assert.ok(walls(0)<.5&&walls(0)>.2);assert.equal(windows(0),0);assert.ok(windows(.1)<windows(.4)&&windows(.4)===windows(.7))
})
