import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,openSync,readSync} from 'node:fs'
import {inflateRawSync} from 'node:zlib'
import {classes,surfaceClass,surfaces,surfaceAt,grip,rumble,loose,pattern,look} from '../public/road-surface.js'
import {under,steps} from '../public/surface-rules.js'
import {roads,hear} from '../public/whoosh-rules.js'
import {wheels} from '../public/puffs-rules.js'
import {grow} from '../public/dirt-rules.js'

test('OSM surface, tracktype and smoothness come down to one of eight classes',()=>{
  const cases=[[{},'asphalt'],[{surface:'asphalt'},'asphalt'],[{surface:'concrete:plates'},'concrete'],[{surface:'paving_stones:30'},'paving_stones'],
    [{surface:'sett'},'sett'],[{surface:'cobblestone'},'sett'],[{surface:'unhewn_cobblestone'},'sett'],[{surface:'fine_gravel'},'compacted'],
    [{surface:'compacted'},'compacted'],[{surface:'gravel'},'gravel'],[{surface:'unpaved'},'dirt'],[{surface:'ground'},'dirt'],[{surface:'dirt'},'dirt'],
    [{surface:'grass'},'grass'],[{surface:'sett;asphalt'},'sett'],[{highway:'track'},'dirt'],[{highway:'track',tracktype:'grade1'},'asphalt'],
    [{tracktype:'grade2'},'gravel'],[{tracktype:'grade5'},'grass'],[{smoothness:'bad'},'asphalt'],[{smoothness:'very_bad'},'dirt'],
    [{surface:'gravel',tracktype:'grade5'},'gravel'],[{surface:'weird'},'asphalt'],[undefined,'asphalt']]
  for(const [tags,want] of cases)assert.equal(surfaceClass(tags),want,JSON.stringify(tags))
  assert.deepEqual(Object.keys(surfaces),classes)
  assert.deepEqual(classes.map(c=>pattern({surface:c})),[0,1,2,3,4,5,6,7]);assert.equal(pattern(null),0);assert.equal(look({}).color,surfaces.asphalt.color)
})
test('loose ground holds less and shakes more than asphalt, cobbles rumble',()=>{
  assert.equal(grip('asphalt'),1);assert.equal(grip(undefined),1)
  assert.ok(grip('sett')<1&&grip('gravel')<grip('compacted')&&grip('dirt')<grip('gravel')&&grip('grass')<grip('dirt'))
  for(const c of classes)assert.ok(grip(c)>=.5&&grip(c)<=1,c)
  assert.equal(rumble('asphalt',30),0);assert.equal(rumble('sett',0),0)
  assert.ok(rumble('sett',20)>rumble('gravel',20)&&rumble('sett',20)>.01&&rumble('sett',20)<.05&&rumble('sett',5)<rumble('sett',15))
  assert.deepEqual(classes.filter(loose),['compacted','gravel','dirt','grass']);assert.equal(loose(null),false)
  // Only asphalt and concrete carry paint.
  assert.deepEqual(classes.filter(c=>surfaces[c].lined),['asphalt','concrete'])
})
test('the surface under a point is the nearest way, null off them',()=>{
  const ways=[{line:[[0,0],[100,0]],width:7,surface:'sett'},{line:[[0,9],[100,9]],width:2,surface:'gravel'},{line:[[0,-30],[100,-30]],width:7}]
  assert.equal(surfaceAt(ways,50,1),'sett');assert.equal(surfaceAt(ways,50,6),'sett');assert.equal(surfaceAt(ways,50,8.8),'gravel')
  assert.equal(surfaceAt(ways,50,-30),'asphalt');assert.equal(surfaceAt(ways,50,20),null);assert.equal(surfaceAt([],0,0),null)
})
test('steps, tyres, dust and mud follow the surface',()=>{
  assert.equal(under({road:'sett'}),'cobbles');assert.equal(under({road:'gravel'}),'gravel');assert.equal(under({road:'dirt'}),'dirt')
  assert.equal(under({road:'grass'}),'grass');assert.equal(under({road:'paving_stones',rain:.6}),'wet');assert.equal(under({road:'asphalt'}),'asphalt')
  assert.equal(under({road:'gravel',snow:true}),'snow');assert.equal(under({road:'sett',snow:true}),'slush')
  for(const c of classes){const k=under({road:c});assert.ok(steps[k]&&roads[k],c)}
  const at=kind=>hear({ride:'Car',speed:15,kind})
  assert.ok(at('cobbles').tyre.gain>at('asphalt').tyre.gain&&at('cobbles').tyre.hz<at('asphalt').tyre.hz&&at('gravel').hiss.gain>0)
  assert.deepEqual(wheels({speed:15,road:true,loose:true}).map(w=>w[0]),['dust'])
  assert.deepEqual(wheels({speed:15,road:true,loose:true,rain:.6}).map(w=>w[0]),['mud'])
  assert.deepEqual(wheels({speed:15,road:true,rain:.6}).map(w=>w[0]),['spray'])
  assert.ok(grow(0,150,'summer',true,true)>.05&&grow(0,150,'summer',true)===0)
})
test('the shipped Tallinn archive knows the Old Town cobbles and the gravel roads',()=>{
  const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url))),fd=openSync(new URL('../server/cities.bin',import.meta.url))
  const tile=key=>{const [o,s]=index[key],b=Buffer.alloc(s);readSync(fd,b,0,s,o);return JSON.parse(inflateRawSync(b))}
  const oldTown=tile('3,-2').ways,pikk=oldTown.filter(w=>w.name==='Pikk')
  assert.ok(pikk.length&&pikk.every(w=>w.surface==='sett'),'Pikk is cobbled')
  assert.ok(tile('-27,9').ways.some(w=>w.name==='Ojakääru tee'&&w.surface==='gravel'))
  for(const w of oldTown)assert.ok(!w.surface||classes.includes(w.surface)&&w.surface!=='asphalt')
})
