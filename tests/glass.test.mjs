// B1149 (M080): breakable glass and lamps, beside the flat tyres (B872).
import test from 'node:test'
import assert from 'node:assert/strict'
import {pane,validGlass,validLamps,crack,hitAt,struck,crashed,looks,brokenKey,lit,broken,gone,paneSpot,belt,merge} from '../public/glass-rules.js'
import {validState} from '../server/state.mjs'
import {T,vehicle,breakage} from '../public/art.js'
import {painted} from '../public/prims-art.js'
import {flatCount} from '../public/tyres.js'

test('B1149 a pane cracks, then goes; two bits a pane; the checks keep it in range', () => {
  let g=crack(0,0);assert.equal(pane(g,0),1)
  g=crack(g,0);assert.equal(pane(g,0),2)
  g=crack(g,0);assert.equal(pane(g,0),2,'gone stays gone')
  g=crack(g,3,2);assert.equal(pane(g,3),2);assert.equal(pane(g,1),0)
  assert.ok(validGlass(g)&&validGlass(0)&&validGlass(170));assert.ok(!validGlass(3)&&!validGlass(-1)&&!validGlass(1.5)&&!validGlass(256))
  assert.ok(validLamps(15)&&!validLamps(16)&&!validLamps(-1))
})

test('B1149 where a bullet enters the body says what breaks: glass above the belt, a lamp at the corner below it', () => {
  const [w,l,roof]=[1.95,4.5,1.45],up=belt(roof)+.2,low=.6
  assert.equal(hitAt(w,l,roof,0,up,-l/2),0,'windscreen')
  assert.equal(hitAt(w,l,roof,.2,up,l/2),1,'rear window')
  assert.equal(hitAt(w,l,roof,-w/2,up,.3),2,'left side window')
  assert.equal(hitAt(w,l,roof,w/2,up,-.3),3,'right side window')
  assert.equal(hitAt(w,l,roof,-.7,low,-l/2),4,'front left headlight')
  assert.equal(hitAt(w,l,roof,.7,low,-l/2),5,'front right headlight')
  assert.equal(hitAt(w,l,roof,-.7,low,l/2),6,'rear left tail lamp')
  assert.equal(hitAt(w,l,roof,.7,low,l/2),7,'rear right tail lamp')
  assert.equal(hitAt(w,l,roof,w/2,low,-l/2+.2),5,'the right flank at the front corner: the right headlight')
  assert.equal(hitAt(w,l,roof,-w/2,low,l/2-.2),6,'the left flank at the back corner: the left tail lamp')
  assert.equal(hitAt(w,l,roof,0,low,-l/2),-1,'the grille in the middle is paint')
  assert.equal(hitAt(w,l,roof,w/2,low,0),-1,'a door is paint')
  assert.equal(hitAt(w,l,roof,w/2,.1,0),-1,'the sill is paint')
})

test('B1149 shots add up; a crash breaks on the side that met it, a hard one at an end takes both lamps', () => {
  let s=[0,0,5].reduce(struck,{glass:0,lamps:0})
  assert.equal(pane(s.glass,0),2);assert.equal(s.lamps,2)
  assert.deepEqual(struck(s,-1),s)
  assert.deepEqual(crashed({glass:0,lamps:0},2,.05),{glass:0,lamps:0},'a scrape breaks nothing')
  s=crashed({glass:0,lamps:0},2,.2);assert.equal(pane(s.glass,2),1);assert.equal(s.lamps,0)
  s=crashed({glass:0,lamps:0},0,.6);assert.equal(pane(s.glass,0),2);assert.equal(s.lamps,3)
  s=crashed({glass:0,lamps:0},1,.35);assert.equal(pane(s.glass,1),1);assert.equal(s.lamps,12)
  assert.deepEqual(gone(crack(0,1),crack(crack(0,1),1)),[1])
  // A report not back from the server yet and the car's state put together: the worse of each.
  assert.deepEqual(merge({glass:crack(0,0,2),lamps:1},{glass:crack(0,0)+crack(0,2),lamps:4}),{glass:crack(0,0,2)+crack(0,2),lamps:5})
})

test('B1149 the shader numbers, the lamps left for the road and what the player is told', () => {
  assert.deepEqual(looks(crack(crack(0,0),3,2),6),{panes:[1,0,0,2],lamps:[0,1,1,0]})
  assert.equal(brokenKey(0,0),'');assert.notEqual(brokenKey(4,0),brokenKey(0,4))
  assert.equal(lit(0,0),1);assert.equal(lit(1,0),.5);assert.equal(lit(3,0),0);assert.equal(lit(3,1),1);assert.equal(lit(8,1),.5)
  assert.equal(broken(0,0),'');assert.match(broken(crack(0,0),1),/tuuleklaas mõranenud.*vasak esituli katki/)
  const [x,,z,ox,oz]=paneSpot(1.95,4.5,1.45,2);assert.ok(x<0&&ox<0&&oz===0&&z===0)
})

test('B1149 a parked ride keeps its glass and lamps in the room state, checked by the server', () => {
  const v={id:'a',type:'Car',x:0,z:0,a:0,wear:1,tyres:1,glass:crack(0,2),lamps:3}
  assert.ok(validState('city',{'ride:a':v}))
  assert.ok(!validState('city',{'ride:a':{...v,glass:3}}))
  assert.ok(!validState('city',{'ride:a':{...v,lamps:99}}))
  assert.ok(validState('city',{'ride:a':{...v,glass:undefined,lamps:undefined}}),'repaired')
})

test('B1149 the body of a broken car gets a shared broken material, the flat tyres stay, repair puts the paint back', () => {
  const o=vehicle(new T.Group(),'Car',0x3458ee,0,1)
  const body=()=>{let m=null;o.traverse(x=>{if(x.isMesh&&x.userData.whole!==undefined||x.material===painted)m??=x});return m}
  assert.equal(body().material,painted)
  breakage(o,crack(0,0),1)
  const first=body().material;assert.notEqual(first,painted)
  const other=breakage(vehicle(new T.Group(),'Car',0x3458ee,0,0),crack(0,0),1)
  let same=null;other.traverse(x=>{if(x.userData.whole)same??=x.material});assert.equal(same,first,'one material per state, shared')
  assert.ok(o.userData.flat,'the flat tyre is still drawn');assert.equal(flatCount(1),1)
  breakage(o,0,0);assert.equal(body().material,painted)
})
test('B1717 the scene holds an unseen sample of each broken car material, with a car body\'s attributes', async () => {
  const {brokenSamples}=await import('../public/vehicles-art.js'),g=brokenSamples(),keys=g.children.map(m=>m.material.customProgramCacheKey())
  assert.deepEqual(keys,['b1149-broken','b1537-wreck']);assert.equal(g.visible,false)
  const car=vehicle(new T.Group(),'Wagon');let body;car.traverse(m=>{if(m.material===painted)body??=m})
  breakage(car,1);assert.equal(body.material,g.children[0].material,'the very material a car with that glass gets')
  for(const m of g.children)assert.equal(m.geometry.attributes.color.itemSize,body.geometry.attributes.color.itemSize)
})
