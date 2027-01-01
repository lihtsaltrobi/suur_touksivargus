// B1261: puddles (puddle-rules.js, puddle.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {forecast} from '../public/weather.js'
import {wetness,hollow,hash,size,fits,mirror,cell,fill,dry,reach,seenTo,shows,blocksAt,BLOCK,SEEN} from '../public/puddle-rules.js'

// A made-up sky: rain from 100 s to 220 s, then dry.
const shower=(t,season)=>({rain:t>=100&&t<220?1:0,snow:season==='winter'})

test('the ground gets wet in rain and dries slowly after; snow freezes it over', () => {
  assert.equal(wetness(90,'spring',shower),0)
  assert.ok(wetness(150,'spring',shower)>.4,'filling');assert.equal(wetness(215,'spring',shower),1)
  const after=wetness(220+dry/2,'spring',shower);assert.ok(after>.4&&after<.6,'half dry '+after)
  assert.equal(wetness(220+dry+20,'spring',shower),0);assert.equal(wetness(200,'winter',shower),0)
  assert.ok(fill<dry)
  // The game's own weather: wet some time after its first downpour, dry in the long clear spell.
  assert.ok(wetness(260,'spring',forecast)>.6);assert.ok(wetness(520,'spring',forecast)<.2);assert.equal(wetness(800,'spring',forecast),0)
})

test('hollows are the same on every computer, about one cell in three, inside their cell', () => {
  assert.deepEqual(hash(3,-7),hash(3,-7));assert.notDeepEqual(hash(3,-7),hash(-7,3))
  let n=0
  for(let i=-40;i<40;i++)for(let j=-40;j<40;j++){
    const h=hollow(i,j);if(!h)continue;n++
    assert.ok(Math.abs(h.x-(i+.5)*cell)<=1&&Math.abs(h.z-(j+.5)*cell)<=1)
    assert.ok(h.rx>=.7&&h.rx<=2.2&&h.rz<=h.rx&&h.from>=.15&&h.from<=.7)
  }
  assert.ok(n/6400>.28&&n/6400<.4,'share '+n/6400)
})

test('deep hollows fill first and every puddle grows with the wet', () => {
  const deep={from:.2},shallow={from:.6}
  assert.equal(size(shallow,.4),0);assert.ok(size(deep,.4)>0);assert.equal(size(deep,1),1);assert.equal(size(null,1),0)
  assert.ok(size(deep,.5)<size(deep,.8))
})

test('B2422: seen as far as it is more than a line high, the big ones farthest, and never at full strength at once', () => {
  assert.ok(seenTo(2.2,2.5)>100&&seenTo(.7,2.5)<80&&seenTo(2.2,100)<=reach&&reach<200)
  for(const r of [.3,.7,1.5,2.2])for(const up of [0,1.7,4,60]){
    const to=seenTo(r,up);assert.equal(shows(to,r,up),0);assert.equal(shows(to*SEEN.whole*.99,r,up),1)
    for(let d=0;d<200;d+=3)assert.ok(shows(d,r,up)-shows(d+3,r,up)>=0&&shows(d,r,up)-shows(d+3,r,up)<.36,'3 m nearer is a small step')
  }
})
test('B2422: the blocks within reach, the nearest first, each in one tile', () => {
  const list=blocksAt(1234,-777),gap=([i,j])=>Math.hypot(Math.max(0,i*BLOCK-1234,1234-(i+1)*BLOCK),Math.max(0,j*BLOCK+777,-777-(j+1)*BLOCK))
  for(let k=1;k<list.length;k++)assert.ok(gap(list[k])>=gap(list[k-1]))
  assert.ok(gap(list[0])===0&&gap(list.at(-1))<=reach);assert.equal(BLOCK%cell,0);assert.equal(150%BLOCK,0)
  for(let a=0;a<6.3;a+=.1)for(const d of [0,60,reach-1]){const i=Math.floor((1234+Math.cos(a)*d)/BLOCK),j=Math.floor((-777+Math.sin(a)*d)/BLOCK);assert.ok(list.some(q=>q[0]===i&&q[1]===j))}
})

test('only on flat paved ground in the open; the flatter the look, the more sky', () => {
  const ok={paved:'asphalt',water:false,slope:.02,deck:0,covered:false}
  assert.ok(fits(ok));for(const k of [{paved:null},{water:true},{slope:.3},{deck:6},{covered:true}])assert.ok(!fits({...ok,...k}))
  assert.equal(mirror(1),.25);assert.equal(mirror(0),1);assert.ok(mirror(.2)>mirror(.6))
  assert.match(readFileSync(new URL('../public/features.js',import.meta.url),'utf8'),/import '\.\/splash\.js' \/\/ B1260\r?\nimport '\.\/puddle\.js' \/\/ B1261/)
  const src=readFileSync(new URL('../public/puddle.js',import.meta.url),'utf8')
  assert.ok(src.includes("0.25 + 0.75 * pow( 1.0 - puddleFacing, 3.0 )"),'the shader mirrors as mirror() does')
})
