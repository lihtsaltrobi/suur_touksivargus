// B1323: the echo of the place (reverb-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {spaces,roomSpace,rays,hit,street,under,glassed,speechShare,slapStep} from '../public/reverb-rules.js'
import {readdirSync} from 'node:fs'

// The rooms are the folders of public/plugins.
const ids=readdirSync(new URL('../public/plugins',import.meta.url))

const house=(x,z,w,d,h)=>({line:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],minX:x,maxX:x+w,minZ:z,maxZ:z+d,h})
const ring=(houses,x=0,z=0,ear=1.6)=>Array.from({length:rays},(_,i)=>{const a=i*2*Math.PI/rays,h=hit(houses,x,z,Math.sin(a),Math.cos(a));return h&&{d:h.d,high:h.top-ear}})

test('a ray stops at the nearest wall and tells how high it is', () => {
  const hs=[house(5,-10,4,20,15),house(20,-10,4,20,30)]
  const h=hit(hs,0,0,1,0)
  assert.ok(Math.abs(h.d-5)<1e-9&&h.top===15)
  assert.equal(hit(hs,0,0,-1,0),null)
  assert.equal(hit(hs,0,0,1,0,4),null,'beyond reach')
})

test('a canyon of high houses rings longer and louder than a low street, and the open field hardly at all', () => {
  // A 10 m wide street between two long rows, 20 m high or 4 m high.
  const row=h=>[house(5,-80,10,160,h),house(-15,-80,10,160,h)]
  const canyon=street(ring(row(20))),low=street(ring(row(4))),open=street(ring([]))
  assert.ok(canyon.wet>low.wet&&low.wet>open.wet,JSON.stringify({canyon,low,open}))
  assert.ok(canyon.tail>low.tail&&low.tail>=open.tail)
  assert.ok(canyon.slap>.02&&canyon.slap<.12&&canyon.echo>0,'the far wall answers back: '+canyon.slap)
  // A ray starting on a wall does not stop there.
  assert.ok(hit([house(0,0,4,4,10)],2,0,0,-1)===null&&hit([house(0,0,4,4,10)],2,0,0,1).d>3.9)
  assert.equal(open.slap,0)
  assert.ok(open.wet<=.03)
  // One high wall on one side only: some echo, but no flutter between walls.
  const one=street(ring([house(5,-80,10,160,20)]))
  assert.ok(one.wet<canyon.wet&&one.slap===0)
})

test('every room has a space: the tunnel and the mine ring long, the shops and flats are small rooms, outdoor games dry', () => {
  assert.ok(ids.length>10)
  for(const id of ids)assert.ok(roomSpace(id),id)
  assert.ok(roomSpace('tunnel').tail>2&&roomSpace('kaevandus').tail>roomSpace('tunnel').tail)
  assert.equal(roomSpace('shop-kunn'),spaces.room)
  assert.equal(roomSpace('home'),spaces.room)
  assert.equal(roomSpace('laulupidu').wet,0)
  for(const s of Object.values(spaces))assert.ok(s.wet>=0&&s.wet<=.45&&s.tail>0&&s.slap<.25&&s.echo<.5&&!s.slap===!s.echo&&s.hz>1000)
})

test('a covered way and a closed vehicle', () => {
  const ways=[{line:[[0,0],[40,0]],width:6,passage:true},{line:[[0,20],[40,20]],width:6,passage:false}]
  assert.ok(under(10,2,ways))
  assert.ok(!under(10,20,ways),'an open street')
  assert.ok(!under(10,8,ways),'beside the tunnel')
  assert.ok(Math.abs(glassed(spaces.tunnel,true).wet-spaces.tunnel.wet*.3)<1e-9)
  assert.equal(glassed(spaces.tunnel,false),spaces.tunnel)
})

test('spoken words get much less of the echo than other sounds, the least in a street (B1776)', () => {
  for(const kind of ['street','passage','tunnel','shop-kunn','city'])assert.ok(speechShare(kind)>0&&speechShare(kind)<=.5,kind)
  assert.ok(speechShare('street')<speechShare('passage')&&speechShare('passage')<speechShare('tunnel'))
})

test("the wall's answer keeps its delay while one walks along a street and takes a new one for another wall (B1776)", () => {
  let d=0;const set=[]
  for(const want of [.05,.052,.047,.055,.06,.09,.092,0,.04]){const n=slapStep(d,want);if(n!==d)set.push(n);d=n}
  assert.deepEqual(set,[.05,.09,0,.04])
})
