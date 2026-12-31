// B2350: what is to be ready before it comes near is readied for the sun's maps too. They are drawn from within the city's picture; for a day that did not
// count, the list filled up (60), nobody was readied any more, and the walk over the city's squares stood still holding every square that went.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
test('a map of the sun, drawn within the picture, empties its list',()=>{
  const line=read('own/frame.js').split('\n').find(l=>l.includes('readyMap(at,scene,camera,pass)')&&l.includes('if('))
  const m=/if\((early&&city&&.*?)\)\{if\(shadow\)readyMap/.exec(line);assert.ok(m,'the line is there')
  const asks=new Function('early','city','shadow','depth','return !!('+m[1]+')')
  assert.equal(asks({},{},true,2),true);assert.equal(asks({},{},true,1),true);assert.equal(asks({},{},false,1),true);assert.equal(asks({},{},false,2),false)
})
test('the walk over the squares begins anew when one has gone, before anything can end it early',()=>{
  const s=read('unseen.js').replace(/\r/g,''),f=s.slice(s.indexOf('function comers('),s.indexOf('const off=q'))
  const anew=f.indexOf('turnOf=null'),out=f.indexOf('return');assert.ok(anew>0&&anew<out);assert.match(f.slice(0,anew),/turnAt!==town\.changes/)
})
