import test from 'node:test'
import assert from 'node:assert/strict'
import {crashSite,line,LINES,NAME} from '../public/treeman-rules.js'

const station={x:0,z:40}
const ways=[
  {name:'Pärnu maantee',width:12,line:[[-200,0],[200,0]]},
  {name:'Kõrvaltänav',width:6,line:[[30,0],[30,100]]},
]
test('the crash site is on the station side of Pärnu maantee, off every carriageway (B1025)',()=>{
  const s=crashSite(ways,station)
  assert.ok(s)
  assert.ok(s.z>6+2.5,'off Pärnu mnt: '+s.z)
  assert.ok(Math.abs(s.x-30)>3+2.5,'off the side street: '+s.x)
  const far=Math.hypot(s.x-station.x,s.z-station.z)
  assert.ok(far>=20&&far<=60,'beside the station: '+far)
})
test('a blocked spot (a building) is skipped',()=>{
  const free=crashSite(ways,station)
  const s=crashSite(ways,station,(x,z)=>Math.hypot(x-free.x,z-free.z)<4)
  assert.ok(s&&Math.hypot(s.x-free.x,s.z-free.z)>=4)
})
test('no station or no streets means no scene',()=>{
  assert.equal(crashSite(ways,null),null)
  assert.equal(crashSite([],station),null)
})
test('he answers with every line in turn and starts again',()=>{
  assert.equal(line(0),LINES[0])
  assert.equal(line(LINES.length),LINES[0])
  assert.equal(new Set(LINES.map((_,i)=>line(i))).size,LINES.length)
  assert.ok(NAME.length>0)
})
