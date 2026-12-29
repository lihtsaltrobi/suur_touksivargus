// B2147: every home has a ceiling with a lamp in every room, and none over a terrace; the camera and the light know it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rooms} from '../public/plugins/home/ceiling.js'
import {listings,plan,roomOf} from '../public/plugins/maakler/rules.js'
const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B2147: a ceiling over every room of every home, open sky over the terraces',()=>{
  let open=0
  for(const l of listings)if(!l.house){ // B2074: the house's own ceilings

    const p=plan(l),r=rooms(roomOf(l),p),ter=p.zones.find(z=>z.kind==='terrass')
    assert.equal(r.front,l.d/2,l.id)
    for(const z of p.zones){
      if(z===ter){assert.ok(Math.abs(r.back-(z.z+z.d/2))<1e-9,l.id+': the ceiling begins at the glass wall');open++}
      else assert.ok(z.z-z.d/2>=r.back-1e-9,l.id+': '+z.kind+' is under it')
    }
    if(!ter)assert.equal(r.back,-l.d/2,l.id)
  }
  assert.ok(open>3)
})
test('B2147: a lamp in every room, none in a wall, on a terrace or in the sauna wall',()=>{
  for(const l of listings)if(!l.house){ // B2074: the house's own ceilings

    const p=plan(l),rm=roomOf(l),{lamps,back}=rooms(rm,p),lit=new Set(lamps.map(q=>q.kind))
    for(const z of p.zones)if(z.kind!=='terrass'&&z.kind!=='köögiNurk')assert.ok(lit.has(z.kind),l.id+': '+z.kind+' has a lamp')
    if(p.worn)assert.equal(lamps.length,1,l.id+': one bulb')
    for(const q of lamps){
      assert.ok(q.z-q.r>back&&q.z+q.r<l.d/2&&Math.abs(q.x)+q.r<l.w/2,l.id)
      for(const b of rm.walls)assert.ok(Math.abs(q.x-b.x)>b.w/2+q.r||Math.abs(q.z-b.z)>b.d/2+q.r,l.id+': a lamp in a wall')
    }
  }
  assert.ok(rooms({width:12,depth:10}).lamps.length>=4) // Korter 62 and the house one builds: no floor plan
})
test('B2147: the camera and a jump stay under the ceiling; furnishing from above has none',()=>{
  const home=read('plugins/home/index.js')
  assert.match(home,/w\.lid=design\?null:\{y:H,back:low\}/)
  assert.match(home,/if\(!design\)lid\(/)
  assert.match(read('rooms.js'),/w\.shell=w\.lid=null/)
  assert.match(read('view.js'),/let lid=w\.game&&w\.lid\?w\.lid\.y-\.3/)
  assert.match(read('movement.js'),/w\.lid&&p\.z>w\.lid\.back\?w\.lid\.y/)
})
