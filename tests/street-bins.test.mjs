// B1618: more bins and bollards (public/street-bins-rules.js) and contact pads under the street's things
// (public/contact-pads-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {BINS,BOLLARD,frameOf,binAt,bollardStreet,crossingBollards,spaced} from '../public/street-bins-rules.js'
import {PADS,padsOf,padShape} from '../public/contact-pads-rules.js'
import {things} from '../public/thing-rules.js'
import {masses} from '../public/mass-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const main={name:'Pärnu mnt',width:10,line:[[0,0],[100,0]]}

test('a bin stands at the pavement\'s outer edge, along the street from what it is by', () => {
  const f=frameOf([main],30,-7)
  assert.equal(f.way,main);assert.ok(Math.abs(f.e-2)<1e-9);assert.equal(f.side,1,'side +1 of streets.js: z<0 for a line along +x')
  const q=binAt(f,BINS.stop,3)
  assert.ok(Math.abs(q.x-(30+BINS.stop))<1e-9);assert.ok(Math.abs(q.z+(5+3-BINS.inset))<1e-9,'out of the walkers\' line by the kerb')
  assert.equal(frameOf([main],30,-40),null,'too far');assert.equal(frameOf([{...main,width:5}],30,-7),null,'no pavement')
})
test('bollards in pairs past both ends of a crossing\'s dropped kerb, on the granite', () => {
  const c={p:[50,0],dir:[1,0],near:-2,far:2},list=crossingBollards(c,[-1,1],10)
  assert.equal(list.length,8)
  for(const q of list){
    assert.ok(Math.abs(Math.abs(q.z)-(5+BOLLARD.kerb))<1e-9)
    assert.ok(Math.abs(q.x-50)>=2+BOLLARD.gap-1e-9,'off the dropped kerb')
  }
  assert.ok(bollardStreet(main));assert.ok(bollardStreet({name:'Tatari',width:8},['','Tallinn','Kesklinna linnaosa','Tõnismäe asum']))
  assert.equal(bollardStreet({name:'Linda',width:7},['','Tallinn','Põhja-Tallinna linnaosa','Kalamaja asum']),false)
  assert.deepEqual(spaced([{x:0,z:0},{x:5,z:0},{x:20,z:0}],14),[{x:0,z:0},{x:20,z:0}])
  assert.ok(things.bollard&&masses.bollard,'a bollard is a thing of the street')
})
test('a pad under each standing thing: dark at its foot, faded out round it', () => {
  const list=[{kind:'lamp',solids:[{x:1,z:2,w:.24,d:.24}]},{kind:'bench',solids:[{x:5,z:5,w:.62,d:1.9,a:.5}]},{kind:'cone',solids:[{x:0,z:0,w:.3,d:.3}]}]
  const pads=padsOf(list,[[9,9,.12]])
  assert.equal(pads.length,3,'not under a loose cone');assert.ok(pads[0].round&&!pads[1].round&&pads[2].round)
  for(const p of pads){
    const {points,faces}=padShape(p)
    assert.equal(faces.length%3,0);assert.ok(faces.every(i=>i>=0&&i<points.length))
    assert.ok(p.dark>0&&points.some(q=>q[2]===Math.min(PADS.most,p.dark))&&points.some(q=>q[2]===0)&&points.every(q=>q[2]<=PADS.most))
    const far=Math.max(...points.map(([x,z])=>Math.hypot(x-p.x,z-p.z)))
    assert.ok(far<=Math.hypot(p.w/2+PADS.fade,p.d/2+PADS.fade)+1e-9)
  }
})
test('street-side.js puts them up last and lays the pads in one mesh a tile', () => {
  const r=read('street-side.js');assert.ok(r.includes('streetBins(t,inside)')&&r.includes('contactPads(t,undefined,undefined,q.laid)'))
  assert.ok(r.indexOf('streetBins(t,inside)')>r.indexOf('yield* posters('))
  const c=read('contact-pads.js');assert.ok(c.includes('polygonOffsetUnits:decal')&&c.includes('depthWrite:false')&&(c.match(/new T\.Mesh\(/g)||[]).length===1)
})
