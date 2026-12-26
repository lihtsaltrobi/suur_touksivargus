// B1309: the bloom's modes, the default per graphics setting and the look by mode and daylight (bloom-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {modes,labels,storeKey,LOW,known,defaultFor,active,looks,settings,kept,levels,full,gate} from '../public/bloom-rules.js'
import {LOW as contactLow} from '../public/contact-rules.js'

test('three modes with Estonian labels, kept under its own key', () => {
  assert.deepEqual(modes,['off','moderate','strong'])
  assert.deepEqual(labels,{off:'Väljas',moderate:'Mõõdukas',strong:'Tugev'})
  assert.equal(storeKey,'bloom')
})

test('a stored choice is read back; anything else is no choice', () => {
  for(const m of modes)assert.equal(known(m),m)
  for(const v of [null,undefined,'','Off','on','soft','1'])assert.equal(known(v),null)
})

test('without a choice it is moderate, off from the low graphics setting up (as contact shadows and unseen.js)', () => {
  assert.equal(LOW,contactLow)
  assert.equal(defaultFor(0),'moderate');assert.equal(defaultFor(1),'moderate')
  assert.equal(defaultFor(2),'off');assert.equal(defaultFor(4),'off')
  assert.equal(active(null,3),'off');assert.equal(active('junk',0),'moderate')
  // A choice wins on any setting.
  assert.equal(active('strong',4),'strong');assert.equal(active('off',0),'off')
})

test('off has no settings; noon and midnight are the day and night looks, dusk between', () => {
  assert.equal(settings('off',.5),null);assert.equal(settings('nope',.5),null)
  for(const m of ['moderate','strong']){
    assert.deepEqual(settings(m,1),looks[m].day)
    assert.deepEqual(settings(m,0),looks[m].night)
    assert.deepEqual(settings(m,0,true),looks[m].room)
    const dusk=settings(m,.5)
    for(const k of Object.keys(looks[m].day)){
      const [a,b]=[looks[m].night[k],looks[m].day[k]].sort((x,y)=>x-y)
      assert.ok(dusk[k]>=a&&dusk[k]<=b,m+' '+k)
    }
    // Out of range or not a number: clamped, a broken clock counts as day.
    assert.deepEqual(settings(m,2),looks[m].day);assert.deepEqual(settings(m,-1),looks[m].night);assert.deepEqual(settings(m,NaN),looks[m].day)
  }
})

test('by day barely noticeable, at night more; strong is stronger than moderate everywhere', () => {
  for(const m of ['moderate','strong']){
    const d=looks[m].day,n=looks[m].night,r=looks[m].room
    assert.ok(d.threshold>n.threshold&&d.strength<n.strength/2,m)
    assert.ok(r.threshold>n.threshold&&r.threshold<d.threshold,m)
    assert.ok(d.colour<n.colour,m+': coloured lights count at night')
  }
  for(const t of ['day','night','room']){
    assert.ok(looks.strong[t].strength>looks.moderate[t].strength,t)
    assert.ok(looks.strong[t].threshold<looks.moderate[t].threshold,t)
  }
  assert.ok(looks.moderate.day.strength<=.5)
})

test('only truly bright spots glow: the sky, grey walls and faces are kept out by day', () => {
  const day=settings('moderate',1),night=settings('moderate',0),srgb=hex=>[hex>>16,hex>>8&255,hex&255].map(v=>v/255)
  assert.equal(kept(srgb(0x86d6ff),day),0,'the clear sky')
  assert.ok(kept(srgb(0xcce6eb),day)<.002,'the fog at the horizon, all but nothing')
  assert.equal(kept([.6,.6,.6],day),0,'a lit grey wall')
  assert.ok(kept([1,1,1],day)>0,'the sun on glossy paint')
  assert.ok(kept([1,1,1],day)<kept([1,1,1],night))
  // At night a saturated neon or red tail light counts by its strongest channel.
  assert.equal(kept([1,.1,.3],day),0)
  assert.ok(kept([1,.1,.3],night)>.2)
  assert.ok(kept([1,.85,.55],night)>.2,'a street lamp')
  // A surface lit orange by a lamp stops short of full (0.89 measured on a night frame): hardly any glow, though its
  // strongest channel is as high as a neon's luma.
  assert.ok(kept(srgb(0xe2935e),night)<.05,'a lit cycle lane')
  assert.ok(kept(srgb(0xe2935e),night)<kept(srgb(0xf476a3),night)/3,'the lane against a pink neon sign')
  assert.equal(kept([.2,.22,.3],night),0,'the night street')
  // The knee: zero below it, growing smoothly through it.
  const s={threshold:.7,knee:.1,colour:0}
  assert.equal(kept([.59,.59,.59],s),0);assert.ok(kept([.65,.65,.65],s)>0);assert.ok(kept([.75,.75,.75],s)>kept([.65,.65,.65],s))
})

test('a channel counts as full only near 1', () => {
  assert.equal(full(gate[0]),0);assert.equal(full(.5),0);assert.equal(full(gate[1]),1);assert.equal(full(1),1)
  assert.ok(full(.92)>0&&full(.92)<1)
})

test('the blur levels halve from half size, at most five, never below 8 pixels', () => {
  assert.deepEqual(levels(1920,1080),[[960,540],[480,270],[240,135],[120,68],[60,34]])
  assert.deepEqual(levels(2560,1440).length,5)
  assert.deepEqual(levels(64,40),[[32,20],[16,10]])
  assert.deepEqual(levels(10,10),[[5,5]])
  assert.deepEqual(levels(1,1),[[1,1]])
})

test('wired: main.js and snaps.js draw through bloom.js, the row sits in the Controls panel like the tone mapping', () => {
  const main=readFileSync(new URL('../public/main.js',import.meta.url),'utf8')
  assert.match(main,/import \{draw\} from '\.\/bloom\.js'/)
  assert.match(main,/show\(draw\)/)
  assert.match(readFileSync(new URL('../public/snaps.js',import.meta.url),'utf8'),/\bdraw\(\)/)
  const bloom=readFileSync(new URL('../public/bloom.js',import.meta.url),'utf8')
  assert.match(bloom,/#controlsSettings/)
  // Off (and the ambient occlusion off, B1213, and no TAA, B1315) is the plain draw, nothing else.
  assert.match(bloom,/if\(mode==='off'&&ao==='off'&&!aa&&!fog&&!halved&&!soft&&!isWebGPU\(renderer\)\)\{if\(city\)release\(\);occlude\(null\);fogLight\.scatter\(null\);idle\(\);plain\(renderer,scene,camera\);return\}/)
  assert.match(readFileSync(new URL('../public/style.css',import.meta.url),'utf8'),/#controlsSettings \.bloom button/)
})
