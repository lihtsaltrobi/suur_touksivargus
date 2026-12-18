// B1201: how a sound carries through the city (propagation-rules.js), on real outlines of the Old Town, Toompark and
// the sea front (tests/fixtures/oldtown-sound.json, from server/cities.bin).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {path,around,bend,lag,arrive,enclosure,shells,margin,open,bendFull,speed} from '../public/propagation-rules.js'
import {damp} from '../public/hush-rules.js'
import {rays,hit,street} from '../public/reverb-rules.js'
import {air,loudness} from '../public/distance-rules.js'

const data=JSON.parse(readFileSync(new URL('./fixtures/oldtown-sound.json',import.meta.url)))
const solid=b=>{const xs=b.line.map(p=>p[0]),zs=b.line.map(p=>p[1]);return {...b,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}}
const houses=data.houses.map(solid)
const ring=([x,z])=>Array.from({length:rays},(_,i)=>{const a=i*2*Math.PI/rays,h=hit(houses,x,z,Math.sin(a),Math.cos(a));return h&&{d:h.d,high:h.top-1.6}})
const house=(x,z,w=10,d=10)=>solid({line:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],h:10})
const [lx,lz]=data.spots.pikk

test('on Pikk street: in sight clear, round one corner partly muffled, behind the block most', () => {
  // Three sounds 40 m from a listener on Pikk: down the street, round the corner of a side street, across the block.
  const sight=path(houses,lx,lz,754.1,-106),corner=path(houses,lx,lz,755.8,-142.9),block=path(houses,lx,lz,679.7,-122.5)
  assert.equal(sight.via,'open');assert.equal(sight.level,1);assert.equal(sight.hz,20000)
  assert.equal(corner.via,'corner',JSON.stringify(corner))
  assert.ok(corner.detour>1&&corner.detour<8,'a few metres round: '+corner.detour)
  assert.equal(block.via,'walls',JSON.stringify(block))
  assert.ok(block.walls>=2)
  assert.ok(sight.level>corner.level&&corner.level>block.level,JSON.stringify({sight,corner,block}))
  assert.ok(sight.hz>corner.hz&&corner.hz>block.hz)
  // Round a corner is never as dull as through a house; behind the block is what B1322 gave through two houses.
  assert.ok(corner.level>damp(1).level&&corner.hz>damp(1).hz)
  assert.deepEqual({level:block.level,hz:block.hz},damp(block.walls))
  // The same both ways.
  assert.equal(path(houses,755.8,-142.9,lx,lz).via,'corner')
})

test('bending round a corner: the longer the detour the duller, up to one house', () => {
  assert.ok(bend(0).level>.85&&bend(0).hz>=5000)
  for(const d of [1,3,6,10])assert.ok(bend(d).level>bend(d+1).level&&bend(d).hz>bend(d+1).hz,String(d))
  assert.ok(Math.abs(bend(bendFull).level-damp(1).level)<1e-9&&Math.abs(bend(bendFull).hz-damp(1).hz)<1e-6)
  assert.deepEqual(bend(40),bend(bendFull))
  // One house, the sound behind its middle or behind one end.
  const h=[house(0,0,10,10)]
  assert.ok(around(h,5,-20,5,30)>bendFull,'behind the middle of a 10 m house is a long way round')
  const end=path(h,8,-20,11,15)
  assert.equal(end.via,'corner');assert.ok(end.detour<1)
  // Two houses of a row meet: no way round between them.
  const row=[house(0,0),house(10,0)]
  assert.equal(path(row,10,-15,10,25).via,'walls')
  // The margin is wide enough for every corner within bendFull.
  assert.ok(margin(100)>=Math.sqrt(bendFull*(200+bendFull))/2)
})

test('the air takes the highs with distance, and far loud sounds come late', () => {
  assert.ok(air(10)>air(100)&&air(100)>air(300))
  assert.equal(lag(5),0,'what is near answers at once')
  assert.ok(Math.abs(lag(300)-.875)<.01,'300 m: about 0.9 s')
  assert.ok(Math.abs(lag(100)-100/speed)<1e-9)
  const far=arrive(300)
  assert.ok(far.hz===air(300)&&far.level===1&&far.lag>.85)
  // Through a block a near sound is duller than the air alone makes it.
  assert.equal(arrive(20,damp(2)).hz,650)
  // An explosion just short of its reach (300 m) is still heard, and late; a shot that far is not.
  assert.ok(loudness('boom',290)>0&&lag(290)>.8&&loudness('shot',290)===0)
})

test('a narrow Old Town street is shut in, the park and the sea front are open: the echo follows', () => {
  const e=Object.fromEntries(Object.entries(data.spots).map(([k,v])=>[k,{closed:enclosure(ring(v)),wet:street(ring(v)).wet,tail:street(ring(v)).tail}]))
  assert.ok(e.puhavaimu.closed>.5&&e.pikk.closed>.3,JSON.stringify(e))
  assert.ok(e.park.closed<.05&&e.shore.closed<.05)
  assert.ok(e.puhavaimu.wet>e.pikk.wet&&e.pikk.wet>2*e.park.wet)
  assert.ok(e.puhavaimu.tail>e.park.tail)
  assert.equal(enclosure([]),0)
})

test('indoors: the street through the walls, and a sound marked indoors heard from the street', () => {
  const h=[house(0,0,20,20)]
  // In the house, a sound out in the street: one shell.
  const out=path(h,10,10,10,-30)
  assert.equal(out.shell,1);assert.ok(out.level<=.4&&out.hz<=800)
  // From the street: a sound at a door (in the outline) is not behind walls unless it is indoors.
  assert.deepEqual(path(h,10,-30,10,10),open)
  const club=path(h,10,-30,10,10,{indoors:true})
  assert.equal(club.shell,1);assert.ok(club.level<.5&&club.hz<1000)
  // Both in the same house: nothing in between.
  assert.equal(path(h,5,5,15,15,{indoors:true}).shell,0)
  assert.equal(shells(h,5,5,15,15),0)
  // Inside one house and the sound behind the next: walls and shell both.
  const both=path([...h,house(40,0,10,20)],10,10,70,10)
  assert.ok(both.shell===1&&both.walls===1&&both.level<.25)
})
