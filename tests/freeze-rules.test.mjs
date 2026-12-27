// B1703: static matrices are frozen (freeze-rules.js, freeze.js): which objects freeze, when a kept matrix counts as
// moved, the dev check's switch, and that what moves a frozen root makes its matrix again.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {EVERY,NAMED,TOLERANCE,drift,moved,freezes,checking,path} from '../public/freeze-rules.js'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const I=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]
const at=(x,y,z)=>[1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]

test('a kept matrix equal to the one made from its parts has not moved',()=>{
  assert.equal(drift(I,I),0);assert.equal(moved(I,I),false)
  assert.equal(moved(at(1150.25,3.5,250),at(1150.25,3.5,250)),false)
})
test('a moved position or turn is found, far from the origin too',()=>{
  assert.equal(moved(at(1150,3.5,250),at(1150,3.6,250)),true)
  assert.equal(moved(at(-2400,0,1800),at(-2400.01,0,1800)),true)
  const turned=[0,0,-1,0, 0,1,0,0, 1,0,0,0, 0,0,0,1]
  assert.equal(moved(I,turned),true)
})
test('rounding at thousands of metres is not a move',()=>{
  const x=2400.123456789,e=x*1e-12
  assert.equal(moved(at(x,0,x),at(x+e,0,x-e)),false)
  assert.ok(TOLERANCE<1e-4)
})
test('only objects that still compose their matrices and are no movers freeze',()=>{
  assert.equal(freezes({matrixAutoUpdate:true},false),true)
  assert.equal(freezes({matrixAutoUpdate:true},true),false)
  assert.equal(freezes({matrixAutoUpdate:false},false),false) // things.js, see-through.js, lean.js set their own
})
test('the dev check runs on a DEBUG server or the ?test page, not for players',()=>{
  assert.equal(checking(true,''),true)
  assert.equal(checking(false,'?test'),true)
  assert.equal(checking(undefined,''),false)
  assert.equal(checking(false,'?test=1'),false)
  assert.ok(EVERY>=1&&EVERY<=5);assert.ok(NAMED>0)
})
test('a path names the objects from below the scene down',()=>{
  const scene={name:'',type:'Scene',parent:null},city={name:'',type:'Group',parent:scene},kiosk={name:'Pank',type:'Group',parent:city}
  assert.equal(path(kiosk),'Group/Pank')
})
test('the tile freezes its static group after the batch, holds its dynamic group, and the scene and city root are held',()=>{
  const city=src('city.js'),main=src('main.js')
  assert.match(city,/dynamic:hold\(group\(root\)\)/)
  assert.ok(city.indexOf('freezing(t.g)')>city.indexOf('batching(t.g,100'),'freeze after batch')
  assert.ok(city.indexOf('freezing(t.g)')<city.indexOf('warm(t.g,t.dynamic)'),'freeze before the swap')
  assert.match(main,/const outside=hold\(group\(hold\(scene\)\)\)/)
})
test('a minigame that shifts the city root makes its matrix again',()=>{
  for(const f of ['plugins/duel/index.js','plugins/hiphop/index.js','plugins/horse/index.js','plugins/laulupidu/index.js']){
    const s=src(f)
    for(const line of s.split('\n').filter(l=>/(w\.outside|\bo)\.(position|rotation)\.(set|y=)/.test(l)&&/outside/.test(l)))
      assert.match(line,/updateMatrix\(\)/,f+': '+line.trim())
  }
})
test('what moves inside a frozen tile is marked a mover before the freeze',()=>{
  assert.match(src('oldtown.js'),/root\.add\(moving\(g\)\)/) // Vana Toomas turns in onBeforeRender
  assert.match(src('plugins/hiphop/index.js'),/build\(moving\(group\(t\.g,/) // the stage's dancers and lights
  const stadium=src('stadium-art.js')
  assert.equal((stadium.match(/pivot=moving\(group\(g,/g)||[]).length,2) // moving heads and sky beams
  assert.match(stadium,/const f=moving\(group\(g,u,y,v,0\)\)/) // the band
})
test('a frozen feature group is lifted through lift(), which makes its matrix again',()=>{
  for(const [f,re] of [['garden.js',/lift\(root,/],['cotton.js',/lift\(root,/],['bank.js',/lift\(g,/],['secret.js',/lift\(hatch,/],['cemetery.js',/lift\(g,/]]){
    assert.match(src(f),re,f)
    assert.match(src(f),/freeze\(/,f)
  }
  assert.match(src('freeze.js'),/export function lift\(o,y\)\{\s*if\(o\.position\.y===y\)return\s*o\.position\.y=y;o\.updateMatrix\(\)/)
})
