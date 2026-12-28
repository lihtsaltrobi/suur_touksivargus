// B2140: everything the game can do is within reach of a controller. The keys and the lines come out of the code
// (dev/pad-keys-rules.mjs); a new key without a button, or a line that names a key a controller has no word for, fails here.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {words} from '../dev/js-words.mjs'
import {report,missing,codesOf,reach} from '../dev/pad-keys-rules.mjs'
import {B,mark,swapped,plain,clean,order,read,movable,count} from '../public/pad-buttons.js'
import {pages,onPage,place,pointed,step,slots} from '../public/pad-wheel-rules.js'
import {streetMark,firstLine} from '../public/pad-street-rules.js'
import {offers,offer,quits,quitting,layer,layerNow} from '../public/pad-extras.js'

const r=report()
test('no action without a button (node dev/pad-keys.mjs tells which)',()=>assert.deepEqual(r.missing,[]))
test('no key on two buttons',()=>assert.deepEqual(r.doubles,[]))
test('no line that names a key of the keyboard to a player with a controller',()=>assert.deepEqual(r.hints.map(h=>h.file+':'+h.line+' '+h.now),[]))
test('it would notice: a new key, and one in a situation that has no button for it',()=>{
  assert.ok(r.codes>300&&r.lines>150)
  assert.equal(missing([{file:'new-thing.js',codes:new Set(['KeyG']),texts:[]}])[0].why,'ei ole tabelis `where`')
  assert.equal(missing([{file:'boats.js',codes:new Set(['KeyU']),texts:[]}])[0].state,'boat')
  assert.deepEqual(words("a('KeyX') // 'KeyY'\nconst q={ArrowUp:1,b:/^Key[AB]$/}").map(w=>w.kind+' '+w.text),['text KeyX','name ArrowUp','name b','regex ^Key[AB]$'])
  assert.deepEqual(codesOf('^Digit[2-4]$'),['Digit2','Digit3','Digit4']);assert.ok(!reach('boat').has('KeyU'))
})
test('the wheel: up is the first, clockwise; what rests points at nothing',()=>{
  assert.equal(pointed(0,-1,8),0);assert.equal(pointed(1,0,8),2);assert.equal(pointed(0,1,8),4);assert.equal(pointed(-.8,0,8),6);assert.equal(pointed(.2,.2,8),-1);assert.equal(pointed(1,0,0),-1)
  for(let n=1;n<=slots;n++)for(let i=0;i<n;i++){const q=place(i,n);assert.equal(pointed(q.x,q.y,n),i)}
  const rows=Array.from({length:11},(_,i)=>i);assert.equal(pages(rows),2);assert.deepEqual(onPage(rows,1),[8,9,10]);assert.equal(pages([]),1)
  assert.equal(step(-1,1,5),0);assert.equal(step(0,-1,5),4);assert.equal(step(4,1,5),0)
})
test('the player\'s own order: a swap, kept whole, and every name follows it',()=>{
  const own=swapped(plain(),B.square,B.r1);assert.equal(own[B.square],B.r1);assert.equal(own[B.r1],B.square);assert.deepEqual(clean(own),own)
  assert.deepEqual(swapped(plain(),B.options,B.cross),plain(),'the menu button stays');assert.ok(!movable(B.options))
  for(const bad of [null,[1,2],Array(count).fill(0),[...plain()].reverse()])assert.deepEqual(clean(bad),plain())
  try{
    order(own);assert.equal(mark(B.square,true),'RB');assert.equal(streetMark('foot','E',{xbox:true}),'RB');assert.match(firstLine('drive',true),/RB väljub/)
    const down=Array(count).fill(false),value=Array(count).fill(0);read({buttons:plain().map(i=>({pressed:i===B.r1,value:+(i===B.r1)}))},down,value)
    assert.ok(down[B.square]&&!down[B.r1]);assert.equal(value[B.square],1)
  }finally{order(plain())}
  assert.equal(mark(B.square,true),'X')
})
test('modules tell the controller of their rows, what would end, and what lies over the game',()=>{
  let on=false;offer('KeyU',()=>on&&'Lõpeta');assert.equal(offers.at(-1).label(),false)
  quits(()=>on?'Töö':'');assert.equal(quitting(),'');layer('veil',{on:()=>on});assert.equal(layerNow(),null)
  on=true;assert.equal(quitting(),'Töö');assert.equal(layerNow().name,'veil');assert.equal(offers.at(-1).label(),'Lõpeta');on=false
})
test('the room is told by the id the game has, which its manifest does not hold',()=>{
  // B2140: gamepad.js read manifest.id, which no mini-game has, so the tables of the rooms were never used in the game itself.
  const text=readFileSync(new URL('../public/gamepad.js',import.meta.url),'utf8')
  assert.match(text,/connected\.room=w\.game\?\.id\|\|''/);assert.doesNotMatch(text,/manifest\.id/)
})
