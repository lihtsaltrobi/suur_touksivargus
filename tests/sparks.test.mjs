// B1297: sparks where a vehicle hits or scrapes (sparks-rules.js, sparks.js, physics.js lastHit).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {solid} from '../public/city.js'
import {drive,lastHit} from '../public/physics.js'
import {metal,burst,most,rate,refill,launch,step,heat,streak,told} from '../public/sparks-rules.js'

const seq=(...v)=>{let i=0;return ()=>v[i++%v.length]}

test('a tap gives none, a hard hit a burst, a wreck no more than the most; light vehicles fewer', () => {
  assert.equal(burst({normal:1,along:2},'Car'),0);assert.equal(burst({normal:2.5,along:0},'Car'),0)
  const hit=burst({normal:10,along:0},'Car');assert.ok(hit>=15&&hit<most,'head-on at 10 m/s '+hit)
  assert.equal(burst({normal:40,along:5},'Truck'),most)
  assert.ok(burst({normal:1.5,along:15},'Car')>=told,'a fast scrape')
  assert.ok(burst({normal:10,along:0},'Bike')<burst({normal:10,along:0},'Moto'))
  assert.equal(metal('Car'),1);assert.ok(metal('Skate')<metal('Bolt'))
})

test('a long scrape is a steady stream, one crash a full burst', () => {
  let store=most,out=0
  for(let i=0;i<60;i++){store=refill(store,1/60);const n=Math.min(Math.floor(store),burst({normal:2,along:16},'Car'));store-=n;out+=n}
  assert.ok(out>=rate*.9&&out<=rate+most,'a second of scraping '+out)
  assert.equal(refill(0,10),most)
})

test('sparks fly off the wall, up and on along the slide, then fall, bounce low and die out', () => {
  const h={x:0,y:.45,z:0,floor:0,nx:0,nz:1,ux:1,uz:0,normal:2,along:15}
  let along=0
  for(const r of [0,.25,.5,.75,.99]){
    const s=launch(h,seq(r,.5,1-r,r))
    assert.ok(s.vz>0,'away from the wall');assert.ok(s.vy>0,'up');along+=s.vx
    assert.ok(s.life>=.35&&s.life<=.9)
  }
  assert.ok(along>0,'on along the scrape')
  const s=launch(h,()=>.5);let t=0
  while(step(s,1/60)){t+=1/60;assert.ok(s.y>=s.floor)}
  assert.ok(t<=.9)
  const slow={...launch(h,()=>.5),life:5};let bounced=0,top=0
  for(let i=0;i<120;i++){step(slow,1/60);if(slow.y===slow.floor&&slow.vy>0){bounced++;if(bounced===1)top=slow.vy}}
  assert.ok(bounced>=1&&top<3,'bounces low '+top)
})

test('white-hot at first, a dull red at the end; streaks a few centimetres to 30', () => {
  const [r,g,b]=heat(0);assert.ok(r===1&&g>.9&&b>.6)
  const late=heat(.9);assert.ok(late[0]<.4&&late[1]<.15);assert.deepEqual(heat(1),[0,0,0])
  assert.equal(streak(0),.05);assert.equal(streak(100),.45);assert.ok(streak(6)>.15)
})

test('physics records where a car hit the wall and how', () => {
  const wall=solid(0,-12,60,.3,3)
  const car={ride:'Car',x:0,y:0,z:0,a:0,speed:25},before=lastHit.n
  let hit=0
  for(let i=0;i<40&&!hit;i++)hit=drive(car,1,.05,[wall],[])
  assert.equal(lastHit.n,before+1);assert.equal(lastHit.normal,hit)
  assert.deepEqual([lastHit.nx,lastHit.nz].map(Math.round),[0,1],'the normal faces the car')
  assert.ok(Math.abs(lastHit.z+12)<1.2,'at the wall '+lastHit.z)
  assert.ok(burst(lastHit,'Car')>=20)
  const scraper={ride:'Car',x:0,y:0,z:-9.5,a:.2-Math.PI/2,speed:20}
  hit=0
  for(let i=0;i<80&&!hit;i++)hit=drive(scraper,1,.05,[wall],[])
  assert.ok(lastHit.along>lastHit.normal*3,'a scrape runs along '+lastHit.along+' '+lastHit.normal)
})

test('the module is wired in and tells the others', () => {
  const src=readFileSync(new URL('../public/sparks.js',import.meta.url),'utf8')
  assert.match(src,/net\.emit\(\{sparks:/);assert.match(src,/onEvent\(115,e=>\{/)
  assert.match(readFileSync(new URL('../public/features.js',import.meta.url),'utf8'),/import '\.\/sparks\.js' \/\/ B1297/)
})
